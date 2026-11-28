function createTick(damage){
    let damage_tick_visual = document.createElement("p")
    damage_tick_visual.innerHTML = damage 
    damage_tick_visual.style.left = String(Math.random()*60+20)+"%"
    setTimeout(() => { damage_tick_visual.remove() }, 10);
}