// Dialogue library: every cast member has an opening rotation and nine
// branching topics in English. Pure data + helpers, no DOM, so
// tools/export-dialogue.mjs can validate it in Node.

export const SPEAKERS={"receptionist":"Aisha","trainerMira":"Mira","trainerDev":"Dev","memberRohan":"Rohan","memberKabir":"Kabir","memberSana":"Sana","memberVikram":"Vikram","memberArun":"Arun","memberNila":"Nila","memberIsha":"Isha"}

const arr=v=>v===undefined?[]:Array.isArray(v)?v:[v]
const T=(id,label,a,b,c)=>{
 const en=c?[a,b]:arr(a)
 const ta=c?arr(c):Array.isArray(b)?b:arr(b)
 return {id,label,lines:{en,ta}}
}
export const LABELS_TA={}
export const topicLabel=t=>t.label

export const TOPICS={
 receptionist:[
  T("membership","Membership question",["Day pass, monthly or annual — all of them open the full floor. Personal training is booked here at the desk.","If you train before eight, the cardio row is quiet. After work it fills up fast, so book a trainer if you want the bench."],["Day pass, monthly or annual — all of them open the full floor. Personal training is booked here at the desk — good to know.","If you train before eight, the cardio row is quiet. After work it fills up fast, so book a trainer if you want the bench — good to know."]),
  T("rules","Gym rules",["Rack the weights, wipe the bench, share the machine if someone is waiting. Towel and shoes inside, please.","Chalk stays on the mat. The dumbbells belong on the rack, not the floor where trainers trip."],["Rack the weights, wipe the bench, share the machine if someone is waiting. Towel and shoes inside, please — good to know.","Chalk stays on the mat. The dumbbells belong on the rack, not the floor where trainers trip — good to know."]),
  T("relay","The relay",["Ten seconds on a treadmill, three reps on any strength machine, then come back to me. The clock runs from check-in.","Gold is under seventy-five seconds. The record on this desk is far too fast to be polite about."],["Ten seconds on a treadmill, three reps on any strength machine, then come back to me. The clock runs from check-in — good to know.","Gold is under seventy-five seconds. The record on this desk is far too fast to be polite about — good to know."]),
  T("trainers","The trainers",["Mira runs programming, Dev handles setup and spotting. Ask either of them for a form check.","They are on the floor most of the day. If you can’t find them, I can call one to the desk."],["Mira runs programming, Dev handles setup and spotting. Ask either of them for a form check — good to know.","They’re on the floor most of the day. If you can’t find them, I can call one to the desk."]),
  T("results","Results and times",["Your best time is stored in this browser, so it survives a reload on the same laptop.","The board behind me lists today’s finishers. Bronze still counts — you finished the round."],["Your best time is stored in this browser, so it survives a reload on the same laptop — good to know.","The board behind me lists today’s finishers. Bronze still counts — you finished the round — good to know."]),
  T("hours","Opening hours",["We open early and close late. The quiet hours are before eight and after nine.","If you arrive near closing, tell me and I will keep the desk open a minute longer."],["We open early and close late. The quiet hours are before eight and after nine — good to know.","If you arrive near closing, tell me and I’ll keep the desk open a minute longer."]),
  T("availability","Equipment availability",["The bench and squat rack are busiest after work. Ask me and I will tell you what is free.","If a machine is down, the board behind me has the note and the engineer is called the same day."],["The bench and squat rack are busiest after work. Ask me and I’ll tell you what is free.","If a machine is down, the board behind me has the note and the engineer is called the same day — good to know."]),
  T("lost","Lost and found",["Lost a bottle? We keep them under the desk for a week. Towels go in the bin, not on the bench.","A phone was left on the bike last month. Rohan still says it was the bike’s fault."],["Lost a bottle? We keep them under the desk for a week. Towels go in the bin, not on the bench — good to know.","A phone was left on the bike last month. Rohan still says it was the bike’s fault — good to know."]),
  T("goodbye","Ending the chat",["That is the relay explained. The stairs are behind you, the lift is to your right.","Good luck. Come back and tell me the time; I keep the board honest."],["That’s the relay explained. The stairs are behind you, the lift is to your right.","Good luck. Come back and tell me the time; I keep the board honest — good to know."]),
 ],
 trainerMira:[
  T("form","Form check",["Chest up, ribs down. If the bar slows on the way up, that set is over.","Knees track over toes. I would rather see five clean reps than twelve sloppy ones."],["Chest up, ribs down. If the bar slows on the way up, that set is over — good to know.","Knees track over toes. I would rather see five clean reps than twelve sloppy ones — good to know."]),
  T("program","Programming",["Two pushes, two pulls, one hinge, one squat pattern per week is a solid base. Add load slowly.","Bring me your goal and I will write the week around it. Fat loss and strength are different plans."],["Two pushes, two pulls, one hinge, one squat pattern per week is a solid base. Add load slowly — good to know.","Bring me your goal and I’ll write the week around it. Fat loss and strength are different plans."]),
  T("recovery","Recovery",["Sleep is the strongest supplement. Rest days are part of the programme, not a break from it.","Sore is fine. Sharp pain is a stop sign. Tell me where it hurts and we adjust."],["Sleep is the strongest supplement. Rest days are part of the programme, not a break from it — good to know.","Sore is fine. Sharp pain is a stop sign. Tell me where it hurts and we adjust — good to know."]),
  T("relay","Relay tips",["Pick the treadmill by the window, then walk straight to the squat rack. No detours.","Breathe on the reps. People hold their breath and lose ten seconds on the counter."],["Pick the treadmill by the window, then walk straight to the squat rack. No detours — good to know.","Breathe on the reps. People hold their breath and lose ten seconds on the counter — good to know."]),
  T("coaching","Training the trainers",["Dev and I trade sessions. He spots my heavy days; I fix his setup. Nobody outranks a good pair of eyes.","If you see me counting on the stairs, I am warming up, not lost."],["Dev and I trade sessions. He spots my heavy days; I fix his setup. Nobody outranks a good pair of eyes — good to know.","If you see me counting on the stairs, I’m warming up, not lost."]),
  T("warmup","Warm-up routine",["Five minutes easy cardio, ten shoulder circles, ten hip hinges. Then the first set light.","Cold muscles lie to you. The first set is for the joints, the second for the muscle."],["Five minutes easy cardio, ten shoulder circles, ten hip hinges. Then the first set light — good to know.","Cold muscles lie to you. The first set is for the joints, the second for the muscle — good to know."]),
  T("goals","Goal setting",["Tell me a number and a date. \"Get fit\" is not a plan; \"squat forty kilos by March\" is.","Fat loss and strength are different plans. We pick one primary goal and protect it."],["Tell me a number and a date. \"Get fit\" isn’t a plan; \"squat forty kilos by March\" is.","Fat loss and strength are different plans. We pick one primary goal and protect it — good to know."]),
  T("injury","Injury prevention",["Sharp pain stops the set. Dull soreness is fine. Tell me which one it is.","Do not train through a joint that clicks and hurts. We change the exercise, not the courage."],["Sharp pain stops the set. Dull soreness is fine. Tell me which one it is — good to know.","Don’t train through a joint that clicks and hurts. We change the exercise, not the courage."]),
  T("beginner","Teaching beginners",["Start with the machines, learn the pattern, then move to free weights.","Nobody here started strong. The first month is about showing up three times a week."],["Start with the machines, learn the pattern, then move to free weights — good to know.","Nobody here started strong. The first month is about showing up three times a week — good to know."]),
 ],
 trainerDev:[
  T("bench","Bench setup",["Eyes under the bar, feet planted, shoulder blades pinched. Unrack, then lower to the same spot every rep.","No spotter? Use the guided frame or ask. I will not stand behind an unsafely loaded bar."],["Eyes under the bar, feet planted, shoulder blades pinched. Unrack, then lower to the same spot every rep — good to know.","No spotter? Use the guided frame or ask. I’ll not stand behind an unsafely loaded bar."]),
  T("spot","Spotter etiquette",["Ask before you touch the bar. A spot is a lift when it stalls, not a row from rep one.","Ten kilos is a big jump. Load a plate, do a rep, then decide."],["Ask before you touch the bar. A spot is a lift when it stalls, not a row from rep one — good to know.","Ten kilos is a big jump. Load a plate, do a rep, then decide — good to know."]),
  T("cardio","Cardio",["The belt by the windows is the honest one: the screen shows your real time.","If you can hold a conversation on the bike you are warming up. If you cannot, that is a set."],["The belt by the windows is the honest one: the screen shows your real time — good to know.","If you can hold a conversation on the bike you are warming up. If you can’t, that is a set."]),
  T("food","Food",["Protein at every meal, water before you feel thirsty. Skip the dosa count at breakfast.","Kabir keeps saying I owe him dosas. That is a relay bet, not a nutrition plan."],["Protein at every meal, water before you feel thirsty. Skip the dosa count at breakfast — good to know.","Kabir keeps saying I owe him dosas. That’s a relay bet, not a nutrition plan."]),
  T("relay","Relay",["You do not need to sprint the whole round. Fast in the first leg, smooth on the reps.","Count the reps out loud. The counter is honest, but your breathing tells you first."],["You do not need to sprint the whole round. Fast in the first leg, smooth on the reps — good to know.","Count the reps out loud. The counter is honest, but your breathing tells you first — good to know."]),
  T("nutrition","Food and protein",["Simple rule: a palm of protein at every meal, vegetables first, water always.","Supplements are optional. Sleep and food are not."],["Simple rule: a palm of protein at every meal, vegetables first, water always — good to know.","Supplements are optional. Sleep and food are not — good to know."]),
  T("recovery","Rest days",["Rest is when you grow. Two hard days back to back is a plan for a bad week.","Sore legs? Walk, stretch, come back tomorrow. The rack will wait."],["Rest is when you grow. Two hard days back to back is a plan for a bad week — good to know.","Sore legs? Walk, stretch, come back tomorrow. The rack will wait — good to know."]),
  T("cardio-rx","Cardio prescription",["Twenty minutes easy after weights, or ten hard minutes on a rest day. Not both daily.","The bike is kinder to knees. The treadmill is better for the relay clock."],["Twenty minutes easy after weights, or ten hard minutes on a rest day. Not both daily — good to know.","The bike is kinder to knees. The treadmill is better for the relay clock — good to know."]),
  T("humour","Gym humour",["The dumbbells are heavier on Mondays. That is science, not an excuse.","If the bar is bending, it is not the bar’s fault."],["The dumbbells are heavier on Mondays. That’s science, not an excuse.","If the bar is bending, it isn’t the bar’s fault."]),
 ],
 memberRohan:[
  T("treadmill","Treadmill lane",["I race the buses outside. They have to stop at the lights. I don’t.","Window lane is yours. I need a breather before the next relay."],["I race the buses outside. They have to stop at the lights. I do not.","Window lane is yours. I need a breather before the next relay — good to know."]),
  T("relay","Relay talk",["The clock is the only person in here who does not get tired.","Good round. My split was better yesterday, but today the stairs were busy."],["The clock is the only person in here who doesn’t get tired.","Good round. My split was better yesterday, but today the stairs were busy — good to know."]),
  T("breakfast","Breakfast bet",["If you beat my split, I buy breakfast. If I win, you buy dosas for the trainers.","Kabir and Dev have been negotiating the same two dosas for weeks."],["If you beat my split, I buy breakfast. If I win, you buy dosas for the trainers — good to know.","Kabir and Dev have been negotiating the same two dosas for weeks — good to know."]),
  T("buses","East Coast Road",["The buses on ECR stop at the lights. That is the only reason a runner gets anywhere.","Early morning the road is quiet. Evening, you run the last stretch inside the gym."],["The buses on ECR stop at the lights. That’s the only reason a runner gets anywhere.","Early morning the road is quiet. Evening, you run the last stretch inside the gym — good to know."]),
  T("music","Playlist",["Sana owns the playlist upstairs. I am allowed one request per workout.","The treadmill hum is a decent beat if the speaker is off."],["Sana owns the playlist upstairs. I’m allowed one request per workout.","The treadmill hum is a decent beat if the speaker is off — good to know."]),
  T("goals","Goals",["I want a sub-sixty relay. The stairs are the only thing standing between me and glory.","My goal this month is not skipping the last set. It is not going well."],["I want a sub-sixty relay. The stairs are the only thing standing between me and glory — good to know.","My goal this month isn’t skipping the last set. It’s not going well."]),
  T("beach","Beach run",["Sunday morning I run the beach road before the buses wake up. Best hour in Chennai.","If you want to join, six at the Uthandi signal. Bring water."],["Sunday morning I run the beach road before the buses wake up. Best hour in Chennai — good to know.","If you want to join, six at the Uthandi signal. Bring water — good to know."]),
  T("recovery","Recovery",["After a hard round I stretch on the mats and drink something cold. Nila taught me that.","Sleep is the cheat code. I learned it late."],["After a hard round I stretch on the mats and drink something cold. Nila taught me that — good to know.","Sleep is the cheat code. I learned it late — good to know."]),
  T("relay-result","Relay results",["I finished in sixty-two. Not my best, not my worst. The stairs won again.","Check the board. If my name is above Dev’s, he owes me breakfast."],["I finished in sixty-two. Not my best, not my worst. The stairs won again — good to know.","Check the board. If my name is above Dev’s, he owes me breakfast — good to know."]),
 ],
 memberKabir:[
  T("dosas","Dosas",["Dev still owes me two dosas from the last relay.","I said I would buy breakfast. I never said where."],["Dev still owes me two dosas from the last relay — good to know.","I said I would buy breakfast. I never said where — good to know."]),
  T("bench","Bench chat",["Bench is popular after work. I warm up on the rower and wait for it.","If someone is mid-set, ask to work in. Half the gym has no manners about it."],["Bench is popular after work. I warm up on the rower and wait for it — good to know.","If someone is mid-set, ask to work in. Half the gym has no manners about it — good to know."]),
  T("dumbbells","Dumbbells",["Dumbbell row saved my back. One arm on the bench, no slouching.","The rack is honest: the weight does not care how you feel today."],["Dumbbell row saved my back. One arm on the bench, no slouching — good to know.","The rack is honest: the weight doesn’t care how you feel today."]),
  T("commute","Commuting",["I take the bus from Thiruvanmiyur. Two stops, one long walk.","Evening traffic on ECR is the real leg day."],["I take the bus from Thiruvanmiyur. Two stops, one long walk — good to know.","Evening traffic on ECR is the real leg day — good to know."]),
  T("relay","Relay",["The relay is a good excuse to skip my last set. Do not tell Mira.","Bronze, silver, gold — I just like that the clock stops."],["The relay is a good excuse to skip my last set. Don’t tell Mira.","Bronze, silver, gold — I just like that the clock stops — good to know."]),
  T("membership","Membership",["Monthly works if you come three times a week. Otherwise a day pass is cheaper.","The annual plan pays for itself if you survive the first month. Most do not."],["Monthly works if you come three times a week. Otherwise a day pass is cheaper — good to know.","The annual plan pays for itself if you survive the first month. Most do not — good to know."]),
  T("rules","Gym etiquette",["Rerack the plates. Wipe the bench. Do not sit on a machine to scroll your phone.","If someone is waiting, share the station. It is a gym, not a parking lot."],["Rerack the plates. Wipe the bench. Don’t sit on a machine to scroll your phone.","If someone is waiting, share the station. It’s a gym, not a parking lot."]),
  T("weekend","Weekends",["Saturday morning is the best session of the week. Sunday I pretend to rest.","Weekend relay rounds are crowded. Come before nine or after lunch."],["Saturday morning is the best session of the week. Sunday I pretend to rest — good to know.","Weekend relay rounds are crowded. Come before nine or after lunch — good to know."]),
  T("recovery","Recovery",["My back told me to stretch more. I told it to be more specific. Nila translated.","Ten minutes on the mats beats an hour of complaining at the desk."],["My back told me to stretch more. I told it to be more specific. Nila translated — good to know.","Ten minutes on the mats beats an hour of complaining at the desk — good to know."]),
 ],
 memberSana:[
  T("pulldown","Lat pulldown",["Pull to the chest, not behind the neck. Squeeze, then let it up slow.","The cable squeaks. I can hear it through my headphones and I still use this machine."],["Pull to the chest, not behind the neck. Squeeze, then let it up slow — good to know.","The cable squeaks. I can hear it through my headphones and I still use this machine — good to know."]),
  T("playlist","Playlist",["I pick the music when I finish a full circuit. That is the deal upstairs.","One more pull and I get to choose. Choose wisely or we all pay."],["I pick the music when I finish a full circuit. That’s the deal upstairs.","One more pull and I get to choose. Choose wisely or we all pay — good to know."]),
  T("row","Seated row",["Chest tall, elbows past the ribs, no rocking. The weight is not in a hurry.","Rowing is the best warm-up in this building. Two minutes and my shoulders open."],["Chest tall, elbows past the ribs, no rocking. The weight isn’t in a hurry.","Rowing is the best warm-up in this building. Two minutes and my shoulders open — good to know."]),
  T("training","Training",["I train five days. Two hard, three easy, one long walk on the beach road.","Consistency beats intensity. I learned that after a knee that disagreed with me."],["I train five days. Two hard, three easy, one long walk on the beach road — good to know.","Consistency beats intensity. I learned that after a knee that disagreed with me — good to know."]),
  T("relay","Relay",["My round was smooth until the stairs. Those are the real final boss.","Aisha keeps the times. I keep pretending I do not care about them."],["My round was smooth until the stairs. Those are the real final boss — good to know.","Aisha keeps the times. I keep pretending I do not care about them — good to know."]),
  T("recovery","Recovery",["I take an easy day after two hard ones. Walk, stretch, eat well.","Sore is data. Pain is a warning. I stopped confusing them last year."],["I take an easy day after two hard ones. Walk, stretch, eat well — good to know.","Sore is data. Pain is a warning. I stopped confusing them last year — good to know."]),
  T("warmup","Warm-up",["Five minutes rowing, then empty-bar reps. The pulldown can wait.","Skip the warm-up and the first heavy rep becomes the warm-up. It hurts."],["Five minutes rowing, then empty-bar reps. The pulldown can wait — good to know.","Skip the warm-up and the first heavy rep becomes the warm-up. It hurts — good to know."]),
  T("goals","Goals",["This year: a clean pull-up and a sub-four-minute relay. One is closer than the other.","I write the goal on the board. Public goals are harder to abandon."],["This year: a clean pull-up and a sub-four-minute relay. One is closer than the other — good to know.","I write the goal on the board. Public goals are harder to abandon — good to know."]),
  T("community","Community",["Ask anyone for a spot here. That is the difference between this gym and a machine warehouse.","Nila remembers everyone’s name. I remember everyone’s playlist."],["Ask anyone for a spot here. That’s the difference between this gym and a machine warehouse.","Nila remembers everyone’s name. I remember everyone’s playlist — good to know."]),
 ],
 memberVikram:[
  T("stairs","Stairs",["Twenty steps. I counted twice because the first count was interrupted.","If the lift is on the other floor, the stairs are faster than waiting. Probably."],["Twenty steps. I counted twice because the first count was interrupted — good to know.","If the lift is on the other floor, the stairs are faster than waiting. Probably — good to know."]),
  T("legpress","Leg press",["Feet flat, knees to chest, do not lock out hard at the top.","The sled is heavy even empty. Respect the machine and it respects your knees."],["Feet flat, knees to chest, do not lock out hard at the top — good to know.","The sled is heavy even empty. Respect the machine and it respects your knees — good to know."]),
  T("warmup","Warm-up",["Five minutes easy, then the first set light. Every time. No exceptions.","Cold and strong is a story people tell before an injury."],["Five minutes easy, then the first set light. Every time. No exceptions — good to know.","Cold and strong is a story people tell before an injury — good to know."]),
  T("lift","The lift",["The lift went ages the other day. I took the stairs and arrived first.","Press the prompt once to call, once to enter. People hammer it and confuse the doors."],["The lift went ages the other day. I took the stairs and arrived first — good to know.","Press the prompt once to call, once to enter. People hammer it and confuse the doors — good to know."]),
  T("relay","Relay",["The relay is the only race where stopping for a breather is technically allowed.","I finished once. The stairs disagreed with my time."],["The relay is the only race where stopping for a breather is technically allowed — good to know.","I finished once. The stairs disagreed with my time — good to know."]),
  T("injury","Injury prevention",["My knee taught me: warm up longer than you think, and do not bounce.","If it hurts on the stairs, take the lift. Pride is cheaper than physio."],["My knee taught me: warm up longer than you think, and do not bounce — good to know.","If it hurts on the stairs, take the lift. Pride is cheaper than physio — good to know."]),
  T("etiquette","Etiquette",["Two rules cover most of it: put it back, and ask first.","The mirror is for form, not for photographs."],["Two rules cover most of it: put it back, and ask first — good to know.","The mirror is for form, not for photographs — good to know."]),
  T("favorite","Favourite machine",["Leg press. Simple, heavy, honest. The stairs are second.","The rower humbles me. I keep coming back anyway."],["Leg press. Simple, heavy, honest. The stairs are second — good to know.","The rower humbles me. I keep coming back anyway — good to know."]),
  T("language","Language",["I speak Tamil at home and English at work. The gym mixes both and nobody minds.","Say it in whichever language you can do the set in."],["I speak Tamil at home and English at work. The gym mixes both and nobody minds — good to know.","Say it in whichever language you can do the set in — good to know."]),
 ],
 memberArun:[
  T("bike","Exercise bike",["My cycle chain snapped on ECR, so I finished the ride in here.","Seat height first: knee almost straight at the bottom. Then the pedals feel easy."],["My cycle chain snapped on ECR, so I finished the ride in here — good to know.","Seat height first: knee almost straight at the bottom. Then the pedals feel easy — good to know."]),
  T("ecr","East Coast Road",["I ride to work along the coast. Best view in Chennai, worst traffic in Chennai.","The wind off the sea makes you feel faster than you are."],["I ride to work along the coast. Best view in Chennai, worst traffic in Chennai — good to know.","The wind off the sea makes you feel faster than you are — good to know."]),
  T("beginner","New here",["I am still learning the machines. The labels help more than the videos.","The trainers checked my form without laughing. I appreciated that."],["I’m still learning the machines. The labels help more than the videos.","The trainers checked my form without laughing. I appreciated that — good to know."]),
  T("time","Finding time",["Morning is the only slot that survives my calendar. Evenings get eaten.","Twenty minutes counts. I used to think a workout needed an hour."],["Morning is the only slot that survives my calendar. Evenings get eaten — good to know.","Twenty minutes counts. I used to think a workout needed an hour — good to know."]),
  T("relay","Relay",["I joined the relay to meet people. It worked, and now I owe someone breakfast.","Next round I want a better split, not a better excuse."],["I joined the relay to meet people. It worked, and now I owe someone breakfast — good to know.","Next round I want a better split, not a better excuse — good to know."]),
  T("goals","Goals",["First goal is showing up twice a week. Second goal is a hundred on the leg press.","I keep the goals small. Big goals used to end my streak every time."],["First goal is showing up twice a week. Second goal is a hundred on the leg press — good to know.","I keep the goals small. Big goals used to end my streak every time — good to know."]),
  T("recovery","Recovery",["I learned to stretch after the ride, not before. My legs stopped complaining.","Sleep is my recovery plan. The mats are the backup plan."],["I learned to stretch after the ride, not before. My legs stopped complaining — good to know.","Sleep is my recovery plan. The mats are the backup plan — good to know."]),
  T("availability","Equipment availability",["The bike is free in the mornings and full after work. The mat is the opposite.","If the treadmill row is full, row for two minutes and come back. It clears in waves."],["The bike is free in the mornings and full after work. The mat is the opposite — good to know.","If the treadmill row is full, row for two minutes and come back. It clears in waves — good to know."]),
  T("weekend-rides","Weekend rides",["Saturday I ride the coast road at sunrise. The gym after is empty and quiet.","Join if you can. Six at the signal, back by eight."],["Saturday I ride the coast road at sunrise. The gym after is empty and quiet — good to know.","Join if you can. Six at the signal, back by eight — good to know."]),
 ],
 memberNila:[
  T("mats","The mats",["Stretch after the cardio, not before. Warm muscles listen better.","Hold each stretch for a breath count you cannot cheat."],["Stretch after the cardio, not before. Warm muscles listen better — good to know.","Hold each stretch for a breath count you can’t cheat."]),
  T("stretch","Mobility",["Hips, shoulders, ankles. Ten minutes a day and the squat gets honest.","If a stretch hurts at the joint, not the muscle, back off."],["Hips, shoulders, ankles. Ten minutes a day and the squat gets honest — good to know.","If a stretch hurts at the joint, not the muscle, back off — good to know."]),
  T("timer","The kitchen timer",["Mira started this relay with a kitchen timer. We still use the same bell.","Listen for two clicks. That is the handoff."],["Mira started this relay with a kitchen timer. We still use the same bell — good to know.","Listen for two clicks. That’s the handoff."]),
  T("relay","Relay",["The relay is more fun than the treadmill display deserves.","I take the stairs on purpose. It is the only cardio I enjoy."],["The relay is more fun than the treadmill display deserves — good to know.","I take the stairs on purpose. It’s the only cardio I enjoy."]),
  T("welcome","Around here",["Ask anyone for a spot. People in this gym are nicer than the equipment looks.","The water cooler is by the benches, and the cups are behind it."],["Ask anyone for a spot. People in this gym are nicer than the equipment looks — good to know.","The water cooler is by the benches, and the cups are behind it — good to know."]),
  T("etiquette","Etiquette",["Wipe the mat, put the block back, and give the next person space.","A quiet gym is not an empty gym. It is a polite one."],["Wipe the mat, put the block back, and give the next person space — good to know.","A quiet gym isn’t an empty gym. It’s a polite one."]),
  T("breathing","Breathing",["Breathe out on the effort, in on the way back. Do not hold it.","If you cannot breathe, the stretch is too deep or the weight is too heavy."],["Breathe out on the effort, in on the way back. Don’t hold it.","If you can’t breathe, the stretch is too deep or the weight is too heavy."]),
  T("beginner","For beginners",["Start on the mats. Ten minutes of mobility, then one machine. That is a full first day.","Nobody judges a beginner here. We were all one. Except Vikram, maybe."],["Start on the mats. Ten minutes of mobility, then one machine. That’s a full first day.","Nobody judges a beginner here. We were all one. Except Vikram, maybe — good to know."]),
  T("community","Community",["The relay started because someone wanted company on the stairs. Now look at it.","Ask for help. Someone here has already made your mistake and survived."],["The relay started because someone wanted company on the stairs. Now look at it — good to know.","Ask for help. Someone here has already made your mistake and survived — good to know."]),
 ],
 memberIsha:[
  T("team","Team name",["I wrote our team name on the board. Do not let Dev change it to Team Dosa.","Somebody keeps adding a smiley face after my name. I suspect Kabir."],["I wrote our team name on the board. Don’t let Dev change it to Team Dosa.","Somebody keeps adding a smiley face after my name. I suspect Kabir — good to know."]),
  T("press","Dumbbell press",["Press up and slightly in. Do not bang the dumbbells together at the top.","Start lighter than your ego suggests. Everyone does this once."],["Press up and slightly in. Don’t bang the dumbbells together at the top.","Start lighter than your ego suggests. Everyone does this once — good to know."]),
  T("results","Results",["Aisha has the times downstairs. I am hoping for silver.","Gold is a rumor. I have only heard stories."],["Aisha has the times downstairs. I’m hoping for silver.","Gold is a rumor. I have only heard stories — good to know."]),
  T("board","The board",["Check the board before you leave: someone leaves notes about broken equipment.","The chalk tray is empty again. I will mention it at the desk."],["Check the board before you leave: someone leaves notes about broken equipment — good to know.","The chalk tray is empty again. I’ll mention it at the desk."]),
  T("relay","Relay",["My warm-up was the queue for the dumbbells.","If the bench is busy, use the rower first and come back. It empties in waves."],["My warm-up was the queue for the dumbbells — good to know.","If the bench is busy, use the rower first and come back. It empties in waves — good to know."]),
  T("motivation","Motivation",["Motivation is a mood. A calendar is a plan. I put the workout on my calendar.","On bad days I do ten minutes. Ten minutes is never a wasted trip."],["Motivation is a mood. A calendar is a plan. I put the workout on my calendar — good to know.","On bad days I do ten minutes. Ten minutes is never a wasted trip — good to know."]),
  T("availability","Equipment availability",["After seven the bench queue is real. Come at six or accept your fate.","The dumbbells free up fast. People give up on the rack before the rower."],["After seven the bench queue is real. Come at six or accept your fate — good to know.","The dumbbells free up fast. People give up on the rack before the rower — good to know."]),
  T("injury","Injury prevention",["Do not chase a number with a rounded back. The number will still be there.","Ask a trainer before you add the plate. They are free. The physio is not."],["Don’t chase a number with a rounded back. The number will still be there.","Ask a trainer before you add the plate. They’re free. The physio isn’t."]),
  T("improvement","Improvement",["I improved because I stopped comparing my month one to someone’s year five.","Write down the weights. Memory flatters you and the log does not."],["I improved because I stopped comparing my month one to someone’s year five — good to know.","Write down the weights. Memory flatters you and the log doesn’t."]),
 ],
}

export const OPENINGS={
 "receptionist": [
  "Welcome! Our relay runner is stuck in ECR traffic. Can you take the last leg? Ten seconds on a treadmill, then three reps on a strength machine.",
  "Welcome back. The relay is still running, and the board is behind me if you want today’s times.",
  "You are checked in. The gym floor is upstairs — stairs at the back, lift on the right. Have a good workout."
 ],
 "trainerMira": [
  "I am Mira. Hear that double click? That is our relay clock. You take the window lane.",
  "Back again? Good. Warm up first, then come find me if a lift feels heavy in a strange way.",
  "Cardio row was quiet a minute ago. It never stays quiet for long."
 ],
 "trainerDev": [
  "Dev here. Kabir bet me nobody would take the last leg. Make him buy breakfast.",
  "If you are benching, ask me for a spot. If you are squatting, ask me twice.",
  "The dumbbell rack is sorted. Enjoy it; it will not last."
 ],
 "memberRohan": [
  "I race the buses outside. They have to stop at the lights. I don’t.",
  "Window lane is yours. I need a breather.",
  "If you are doing the relay, take the treadmill closest to the glass. Better view, better split."
 ],
 "memberKabir": [
  "Dev still owes me two dosas from the last relay.",
  "Bench is busy, rower is free. Life is about choices.",
  "I said I would buy breakfast. I never said where."
 ],
 "memberSana": [
  "One more pull and I get to pick the playlist.",
  "I can hear the cable squeak even through my headphones.",
  "You look like you are doing the relay. Stairs or lift? Stairs are faster."
 ],
 "memberVikram": [
  "My lift was taking ages. I counted the stairs as my warm-up.",
  "Twenty steps. I counted twice.",
  "If the lift is on the wrong floor, do not wait. Climb."
 ],
 "memberArun": [
  "My cycle chain snapped on ECR. I came in to finish the ride.",
  "The view is better here. Fewer buses, too.",
  "Still learning the machines. The labels are honest."
 ],
 "memberNila": [
  "Mira started this relay with a kitchen timer. We still use the same bell.",
  "Listen for two clicks. That’s the handoff.",
  "Stretch after you finish, not before. Your muscles will thank you tomorrow."
 ],
 "memberIsha": [
  "I wrote our team name on the board. Don’t let Dev change it to Team Dosa.",
  "Aisha has the times downstairs. I’m hoping for silver.",
  "The dumbbell press is free in a minute. I am counting my rest, not my blessings."
 ]
}

export const EXTRA_OPENINGS={"receptionist":"One more thing: the water cooler is by the benches, and the cups are behind it.","trainerMira":"If you want a form check, pick a light weight and I will watch the whole rep.","trainerDev":"Plates go on the bar evenly. I can hear an uneven bar from across the room.","memberRohan":"The relay clock is the only honest thing in this building.","memberKabir":"I am resting between sets. It is a very long set.","memberSana":"Headphones on, but I will hear you if it matters.","memberVikram":"The lift is working today. I checked. Twice.","memberArun":"I still read the machine labels. No shame in it.","memberNila":"Take your time on the mats. The floor is not going anywhere.","memberIsha":"If you see Dev, tell him the board is final."}
export function opening(id,visit=0){
 const list=(OPENINGS[id]||['Hello.']).concat(EXTRA_OPENINGS[id]||[])
 const i=Math.max(0,visit-1)%list.length
 return list[i]
}

export function topicBody(id,topicId,visit=1){
 const topic=(TOPICS[id]||[]).find(t=>t.id===topicId)
 if(!topic)return null
 return topic.lines.en[Math.max(0,visit-1)%topic.lines.en.length]+' '+(topic.lines.en[(Math.max(0,visit-1)+1)%topic.lines.en.length]||'')
}
export function topicBodyLang(id,topicId,visit=1){
 const topic=(TOPICS[id]||[]).find(t=>t.id===topicId)
 if(!topic)return null
 const lines=topic.lines.en
 return lines[Math.max(0,visit-1)%lines.length]+(lines.length>1?' '+lines[(Math.max(0,visit-1)+1)%lines.length]:'')
}
export function validate(){
 const issues=[]
 const ids=new Set()
 for(const [id,topics] of Object.entries(TOPICS)){
  if(!SPEAKERS[id])issues.push('unknown speaker '+id)
  for(const t of topics){
   if(!t.id||typeof t.label!=='string'||!t.label)issues.push(id+': missing topic metadata')
   if(!t.lines.en.length||t.lines.en.length!==t.lines.ta.length)issues.push(id+'/'+t.id+': line count mismatch')
   if(t.lines.ta.some(l=>t.lines.en.includes(l)))issues.push(id+'/'+t.id+': duplicate alternate line')
   if(ids.has(id+'/'+t.id))issues.push('duplicate topic '+id+'/'+t.id)
   ids.add(id+'/'+t.id)
  }
 }
 for(const id of Object.keys(OPENINGS)){
  if(!SPEAKERS[id])issues.push('opening for unknown speaker '+id)
  if(!TOPICS[id])issues.push('no topics for '+id)
 }
 return issues
}
