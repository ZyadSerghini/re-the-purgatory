// Scene 1's music: started by the intro's "enter" click (browsers only play sound after one),
// faded out by scene 1 once it's won. Outside React so it carries on from one to the other.
const music = new Audio('/sounds/scene1.mp3')
music.loop = true

export default music
