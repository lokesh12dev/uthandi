import Cocoa
import Network
import WebKit

// WebKit needs a normal origin for ES modules, media ranges and saved games.
// Bind only to IPv4 loopback and serve the immutable game directory.
final class GameHost {
  private let queue = DispatchQueue(label: "app.forge.uthandi.assets")
  private var listener: NWListener?
  private let root = Bundle.main.resourceURL!.appendingPathComponent("Game")
    .resolvingSymlinksInPath()
  private let types = [
    "html": "text/html; charset=utf-8", "js": "text/javascript", "css": "text/css",
    "json": "application/json", "png": "image/png", "webp": "image/webp", "jpg": "image/jpeg",
    "ttf": "font/ttf", "mp3": "audio/mpeg", "wav": "audio/wav", "mp4": "video/mp4",
    "m4a": "audio/mp4", "glb": "model/gltf-binary", "txt": "text/plain",
  ]
  func start(_ port: UInt16, completion: @escaping (URL?) -> Void) {
    let params = NWParameters.tcp
    params.requiredLocalEndpoint = .hostPort(
      host: "127.0.0.1", port: NWEndpoint.Port(rawValue: port)!)
    params.allowLocalEndpointReuse = true
    do {
      let server = try NWListener(using: params)
      listener = server
      server.newConnectionHandler = { [weak self] connection in
        guard let self = self else {
          connection.cancel()
          return
        }
        connection.start(queue: self.queue)
        self.queue.asyncAfter(deadline: .now() + 30) { [weak connection] in connection?.cancel() }
        self.read(connection, Data())
      }
      server.stateUpdateHandler = { [weak self, weak server] state in
        switch state {
        case .ready:
          guard let actual = server?.port?.rawValue else { return }
          if !CommandLine.arguments.contains("--verify-game") { UserDefaults.standard.set(Int(actual), forKey: "gamePort") }
          let url = URL(string: "http://127.0.0.1:\(actual)/index.html?controls=desktop")
          DispatchQueue.main.async { completion(url) }
        case .failed:
          server?.cancel()
          if port != 0 {
            self?.start(0, completion: completion)
          } else {
            DispatchQueue.main.async { completion(nil) }
          }
        default: break
        }
      }
      server.start(queue: queue)
    } catch { DispatchQueue.main.async { completion(nil) } }
  }
  private func read(_ c: NWConnection, _ partial: Data) {
    c.receive(minimumIncompleteLength: 1, maximumLength: 16384) {
      [weak self] data, _, ended, error in
      guard let self = self, let bytes = data, error == nil else {
        c.cancel()
        return
      }
      var request = partial
      request.append(bytes)
      guard request.count <= 32768, let text = String(data: request, encoding: .utf8) else {
        c.cancel()
        return
      }
      guard text.contains("\r\n\r\n") else {
        if ended { c.cancel() } else { self.read(c, request) }
        return
      }
      self.serve(c, text)
    }
  }
  private func serve(_ c: NWConnection, _ text: String) {
    func finish(_ status: String, _ headers: String = "", _ body: Data? = nil) {
      let head =
        "HTTP/1.1 \(status)\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\nCache-Control: no-store\r\n\(headers)\r\n"
      c.send(
        content: Data(head.utf8),
        completion: .contentProcessed { error in
          guard error == nil, let body = body, !body.isEmpty else {
            c.cancel()
            return
          }
          c.send(content: body, completion: .contentProcessed { _ in c.cancel() })
        })
    }
    let lines = text.components(separatedBy: "\r\n")
    let parts = lines[0].split(separator: " ")
    guard parts.count == 3, parts[0] == "GET" || parts[0] == "HEAD",
      let port = listener?.port?.rawValue,
      lines.contains(where: { $0.lowercased() == "host: 127.0.0.1:\(port)" }),
      let path = parts[1].split(separator: "?").first?.removingPercentEncoding,
      path.hasPrefix("/"), !path.contains("\0"), !path.split(separator: "/").contains("..")
    else {
      finish("400 Bad Request")
      return
    }
    let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
      .resolvingSymlinksInPath()
    guard file.path.hasPrefix(root.path + "/"),
      let data = try? Data(contentsOf: file, options: .mappedIfSafe)
    else {
      finish("404 Not Found")
      return
    }
    let count = data.count
    var range = 0..<count
    var status = "200 OK"
    var headers =
      "Content-Type: " + (types[file.pathExtension.lowercased()] ?? "application/octet-stream")
      + "\r\nAccept-Ranges: bytes\r\n"
    if let line = lines.first(where: { $0.lowercased().hasPrefix("range: bytes=") }) {
      let fields = line.dropFirst(13).split(separator: "-", omittingEmptySubsequences: false)
      let start = fields.first.flatMap { Int($0) } ?? -1
      let end = min(count - 1, fields.last.flatMap { Int($0) } ?? (count - 1))
      guard fields.count == 2, start >= 0, start <= end else {
        finish("416 Range Not Satisfiable", "Content-Range: bytes */\(count)\r\n")
        return
      }
      range = start..<(end + 1)
      status = "206 Partial Content"
      headers += "Content-Range: bytes \(start)-\(end)/\(count)\r\n"
    }
    headers += "Content-Length: \(range.count)\r\n"
    finish(status, headers, parts[0] == "HEAD" ? nil : data[range])
  }
}

final class Game: NSObject, NSApplicationDelegate, WKNavigationDelegate {
  private let host = GameHost()
  private var window: NSWindow!
  private var view: WKWebView!
  private var origin: URL?
  private let test = CommandLine.arguments.contains("--verify-game")
  func applicationDidFinishLaunching(_ n: Notification) {
    let menu = NSMenu()
    let item = NSMenuItem()
    let actions = NSMenu()
    menu.addItem(item)
    item.submenu = actions
    actions.addItem(
      withTitle: "About Forge ECR",
      action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
    let screen = actions.addItem(
      withTitle: "Toggle Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)),
      keyEquivalent: "f")
    screen.keyEquivalentModifierMask = [.control, .command]
    actions.addItem(withTitle: "Reload Game", action: #selector(reloadGame), keyEquivalent: "r")
      .target = self
    actions.addItem(
      withTitle: "Minimize", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
    actions.addItem(
      withTitle: "Quit Forge ECR", action: #selector(NSApplication.terminate(_:)),
      keyEquivalent: "q")
    NSApp.mainMenu = menu
    let area = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1280, height: 800)
    let width = min(1440, area.width * 0.92, (area.height - 80) * 16 / 9)
    let rect = NSRect(x: 0, y: 0, width: width, height: width * 9 / 16)
    let config = WKWebViewConfiguration()
    config.mediaTypesRequiringUserActionForPlayback = []
    // Consume gameplay keys before WebKit forwards an unhandled printable
    // key to the macOS responder chain. Keep normal text input and shortcuts.
    let controls = WKUserScript(source: """
      document.documentElement.dataset.macApp='1'
      window.addEventListener('keydown',e=>{
        if(e.metaKey||e.altKey||e.isComposing||e.target.isContentEditable||
           e.target.closest?.('input,textarea,select,[role=textbox]'))return
        if(/^Key[A-Z]$|^(Digit|Numpad)[0-9]$/.test(e.code)||
           (e.code==='Space'&&window.meridianApi?.ui.mode==='play')){
          e.preventDefault()
          if(e.repeat)e.stopImmediatePropagation()
        }
      },true)
      """, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    config.userContentController.addUserScript(controls)
    view = WKWebView(frame: rect, configuration: config)
    view.navigationDelegate = self
    window = NSWindow(
      contentRect: rect, styleMask: [.titled, .closable, .resizable, .miniaturizable],
      backing: .buffered, defer: false)
    window.isReleasedWhenClosed = false
    window.title = "Forge ECR — The Last Set"
    window.contentMinSize = NSSize(width: 800, height: 450)
    window.collectionBehavior = [.fullScreenPrimary]
    window.contentView = view
    if test { window.level = .floating }
    window.center()
    window.makeKeyAndOrderFront(nil)
    window.makeFirstResponder(view)
    NSApp.activate(ignoringOtherApps: true)
    host.start(test ? 0 : UInt16(clamping: UserDefaults.standard.integer(forKey: "gamePort"))) { url in
      guard let url = url else {
        self.failure("Could not start the offline game service.")
        return
      }
      self.origin = url
      self.view.load(URLRequest(url: url))
    }
    if test { check(0) }
  }
  @objc private func reloadGame() { view.reload() }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    let url = action.request.url
    decisionHandler(
      url?.scheme == "http" && url?.host == "127.0.0.1" && url?.port == origin?.port
        ? .allow : .cancel)
  }
  func failure(_ message: String) {
    if test {
      print(message)
      exit(1)
    }
    let alert = NSAlert()
    alert.messageText = "Forge ECR could not load"
    alert.informativeText = message
    alert.runModal()
    NSApp.terminate(nil)
  }
  func webView(
    _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
    withError error: Error
  ) { failure(error.localizedDescription) }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    failure("The graphics process stopped. Reopen the game to try again.")
  }
  func check(_ tick: Int) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
      self.view.evaluateJavaScript(
        """
        (()=>{
          const a=window.meridianApi,f=document.querySelector('#failure')
          if(f&&!f.hidden)return 'FAIL '+f.innerText.slice(0,500)
          if(!a?.gym?.people?.loaded||!a.gym.people.player.loaded)return document.querySelector('#stage')?.textContent||'Loading'
          if(a.ui.mode!=='play'){document.querySelector('#quickPlay')?.click();return 'Starting'}
          if(!window.keyProbe){
            window.keyProbe={downs:0,ups:0}
            window.addEventListener('keydown',e=>{
              if(e.code==='KeyW'&&e.isTrusted&&e.defaultPrevented)keyProbe.downs++
            },true)
            window.addEventListener('keyup',e=>{if(e.code==='KeyW'&&e.isTrusted)keyProbe.ups++},true)
            return 'Testing keyboard'
          }
          if(!window.checkStart){
            if(keyProbe.downs!==1||keyProbe.ups!==1||a.game.keys.has('KeyW'))return 'FAIL keyboard '+JSON.stringify(keyProbe)

            window.checkStart=a.time
            a.powers.select('storm');a.powers.storm.cast()
          }
          const k=a.powers.storm
          window.orbitSeen ||= k.phase==='orbit'

          const gl=a.renderer.getContext()
          if(gl.isContextLost()||gl.getError())return 'FAIL WebGL'
          return (window.orbitSeen&&k.phase==='ready'&&a.time-checkStart>3?'PASS ':'')+
            [a.ui.mode,a.settings.quality,a.gym.people.player.loaded,a.car.root.name,k.phase,a.time,document.visibilityState].join(' ')
        })()
        """
      ) { value, error in
        let result = value as? String ?? String(describing: error)
        print(result)
        fflush(stdout)
        if result == "Testing keyboard" {
          for i in 0...7 {
            let key = NSEvent.keyEvent(with: i == 7 ? .keyUp : .keyDown, location: .zero,
              modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
              windowNumber: self.window.windowNumber, context: nil, characters: "w",
              charactersIgnoringModifiers: "w", isARepeat: i > 0 && i < 7, keyCode: 13)!
            self.window.sendEvent(key)
          }
        }
        if result.hasPrefix("FAIL") || tick >= 60 { exit(1) }
        if result.hasPrefix("PASS") {
          self.view.takeSnapshot(with: nil) { image, _ in
            if let raw = image?.tiffRepresentation,
              let jpg = NSBitmapImageRep(data: raw)?.representation(using: .jpeg, properties: [:])
            {
              try? jpg.write(
                to: URL(fileURLWithPath: FileManager.default.currentDirectoryPath + "/mac-game.jpg")
              )
            }
            exit(0)
          }
        } else {
          self.check(tick + 1)
        }
      }
    }
  }
}
let app = NSApplication.shared
let game = Game()
app.setActivationPolicy(.regular)
app.delegate = game
app.run()
