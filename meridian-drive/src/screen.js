// A locked portrait browser still presents a landscape playfield. Browser hit
// testing handles the rotated buttons. Convert only continuous drag coordinates.
export function sideways(){
 return innerHeight>innerWidth&&document.documentElement.classList.contains('touch-play')
}
export function viewport(){
 return sideways()?{w:innerHeight,h:innerWidth}:{w:innerWidth,h:innerHeight}
}
export function point(e){
 return sideways()?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY}
}
export function bounds(node){
 const r=node.getBoundingClientRect()
 return sideways()?{left:r.top,top:innerWidth-r.right,width:r.height,height:r.width}:r
}
