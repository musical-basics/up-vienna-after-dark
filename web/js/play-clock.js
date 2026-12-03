// The domain's play clock (2026-11-30): thirty minutes of playing with no
// account, shared by every game at app.ultimatepianist.com. The clock and its
// wall are Ultimate Pianist's own files (piano-game web/js/playclock.js and
// playwall.js), loaded from the game's address, so there is one clock and one
// copy of it. On this game's own address, or its own server, they are not
// there: then nothing is counted and nothing is ever asked. A game never fails
// for want of it.
//
// The file is the same in every game that carries it.
const UNDER_THE_GAME = /^\/(piano-attack|echo|encore|jam-night|scale-racer|vienna-after-dark)\//.test(location.pathname);
let play = null;

// opts: what pagePlay (playwall.js) takes: game, probe, and for a page with its
// own sign-in uid, rpc, signUp, signIn. onReady when the clock is there.
export function startPlayClock({ onReady = null, ...opts }) {
  if (!UNDER_THE_GAME) return;
  import(/* the game's own file */ new URL("/js/playwall.js", location.origin).href)
    .then((m) => { play = m.pagePlay(opts); onReady?.(play); })
    .catch(() => { /* not there: no clock */ });
}
// is the clock here at all?
export const hasPlayClock = () => !!play;
// may a play start? (true with no clock; false, and the wall, when the time is up)
export const mayPlay = (door) => !play || play.may(door);
// a note from a MIDI keyboard or a microphone: the page heard its player
export const playTouch = () => play?.touch();
