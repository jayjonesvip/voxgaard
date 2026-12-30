const icons = {
  tide: '<path fill="#854c27" d="M1 5h14v7H1z"/><path fill="#e3aa5c" d="M1 4h14v6H1z"/><path fill="#fff1af" d="M2 4h12v1H2z"/><path fill="#6d3923" d="M4 4h1v4H4zm3 0h1v4H7zm3 0h1v4h-1zm2 0h1v4h-1z"/><path fill="#68cbda" d="M2 3h1v10H2z"/>',
  bell: '<path fill="#b97827" d="M6 1h4v3h2v2h1v5h2v2H1v-2h2V6h1V4h2zM7 13h2v2H7z"/><path fill="#ffdc7d" d="M1 11h14v1H1zM5 5h6v1H5zM4 6h3v4H4z"/><path fill="#fff4b6" d="M4 6h1v3H4z"/>',
  peg: '<path fill="#93512a" d="M1 1h5v2h2v2H6v2h2v2h2v2h2v2h2v2h-4v-2H8v-2H6V9H4V7H2V5H1z"/><path fill="#ffcb81" d="M1 1h5v3H1zM5 5h2v2H5zm2 2h2v2H7zm2 2h2v2H9zm2 2h2v2h-2z"/>',
  bead: '<path fill="#3793ad" d="M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2z"/><path fill="#89e6ea" d="M5 2h6v2h2v6H4V4h1z"/><path fill="#fff" d="M4 4h3v2H4z"/><path fill="#154564" d="M7 7h3v3H7z"/>',
  wool: '<path fill="none" stroke="#579dcd" stroke-width="3" d="M2 14L12 4H5v6h7V4M4 4l10 10"/><path fill="#9fe6ff" d="M4 3h7v2H4zm2 4h3v3H6z"/>',
  hearth: '<path fill="#c27a34" d="M5 1h6v5h2v2h2v6h-2v1H3v-1H1V8h2V6h2z"/><path fill="#ffdb7a" d="M4 3h8v2H4zm-1 5h10v5H3z"/><path fill="#32767f" d="M5 5h6v2H5zm-2 4h10v4H3z"/><path fill="#80ebd1" d="M7 7h2v6H7zm-2 2h6v2H5z"/><path fill="#fff4d0" d="M7 9h2v2H7z"/>',
  iron: '<path fill="#485767" d="M0 9l4-5 8-2 4 5v4l-10 3-6-2z"/><path fill="#b2cad2" d="M0 9l4-5 8-2 4 5-10 3z"/><path fill="#ecf6f3" d="M2 8l2-4 8-2 1 2-8 2-1 2z"/><path fill="#7895a6" d="M6 10l10-3v3L6 13z"/>',
  armor:
    '<path fill="#65331f" d="M2 2h4v2h4V2h4v3h2v4h-3v6H3V9H0V5h2z"/><path fill="#b96532" d="M4 3h2v2h4V3h2v11H4z"/><path fill="#e9964e" d="M2 3h2v4H0V5h2zm10 0h2v2h2v2h-4zM5 6h6v2H5z"/><path fill="#603d32" d="M3 10h10v2H3z"/><path fill="#ffce74" d="M7 10h2v2H7zM4 3h2v2H4zm6 0h2v2h-2z"/>',
  board:
    '<path fill="#efbe68" d="M5 0h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H1v-2H0V5h1V3h2V1h2z"/><path fill="#87402b" d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2z"/><path fill="#38988a" d="M5 2h3v6H2V5h1V3h2zm3 6h6v3h-1v2h-2v1H8z"/><path fill="#243745" d="M6 5h4v1h1v4h-1v1H6v-1H5V6h1z"/><path fill="#abc3cd" d="M6 6h4v4H6z"/><path fill="#fff2ce" d="M6 6h3v1H7v2H6z"/>',
  fish: '<path fill="#75b9c7" d="M0 4l4 3 3-3h6v2h2v2h1v2h-2v1h-2v1H7L4 9l-4 3z"/><path fill="#d4e7df" d="M5 8h10v2h-2v1H7z"/><path fill="#132833" d="M11 6h2v2h-2z"/><path fill="#548198" d="M7 2h3v2H7zM7 12h3v2H7z"/>',
  map: '<path d="M1 3l5-2 4 2 5-2v12l-5 2-4-2-5 2zM6 1v12m4-10v12" fill="none" stroke="currentColor" stroke-linejoin="round"/>',
  exit: '<path d="M8 2H2v12h6M5 8h10m-4-4 4 4-4 4" stroke="currentColor" fill="none" stroke-width="1.5"/>',
  backup:
    '<path d="M8 1v9m-4-4 4 4 4-4M2 10v4h12v-4" stroke="currentColor" stroke-width="1.5" fill="none"/>',
  book: '<path d="M1 2l5 1 2 2 2-2 5-1v10l-5 1-2 2-2-2-5-1zM8 5v10" stroke="currentColor" fill="none"/>',
  play: '<path d="M4 2l10 6-10 6z"/>',
  heart:
    '<path fill="#451d20" d="M0 4h2V2h5v2h2V2h5v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0z"/><path fill="#f4413d" d="M1 5h2V3h3v2h4V3h3v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z"/><path fill="#ffb59c" d="M3 5h3v1H4v2H3z"/>',
  bolt: '<path fill="#53f4cc" stroke="#0e3e35" d="M8 0h6l-4 6h4L4 16l2-7H2z"/>',
  people:
    '<path d="M6 1h4v5H6zM0 4h4v4H0zm12 0h4v4h-4zM5 7h6v2h1v6H4V9h1zM0 9h3v5H0zm13 0h3v5h-3z"/>',
  pause: '<path d="M4 3h3v10H4zm5 0h3v10H9z"/>',
  bag: '<path stroke="currentColor" fill="none" d="M6 4V1h4v3M2 6l2-3h8l2 3v8H2zM2 7l6 2 6-2"/><path d="M7 7h2v4H7zM0 8h2v5H0zm14 0h2v5h-2z"/>',
  shield:
    '<path d="M8 1l6 2v5q0 4-6 7-6-3-6-7V3z" fill="none" stroke="currentColor"/><path d="M8 3l4.5 1.3V8q0 2.6-4.5 5z"/>',
  blade:
    '<path d="M6 8l6-6 3-1-1 3-6 6zM2 7l1-1 7 7-1 1zM1 13l4-4 2 2-4 4H1z"/>',
  sword:
    '<path fill="#91b1be" d="M4 9h2V7h2V5h2V3h2V1h4v4h-2v2h-2v2h-2v2H6z"/><path fill="#fff" d="M5 8h1V6h2V4h2V2h2V1h3v1h-1v2h-2v2h-2v2H8v2H5z"/><path fill="#a36533" d="M1 13h2v-2h2V9h2v3H5v2H3v2H1z"/><path fill="#ffcd57" d="M2 6h3v2h2v2h2v2h2v2H8v-2H6v-2H4V8H2zM0 13h3v3H0z"/>',
  bread:
    '<path fill="#9b4b24" d="M1 9h2V7h2V5h2V3h6v1h2v6h-2v2h-3v2H7v1H2v-2H1z"/><path fill="#ef9d38" d="M1 9h2V7h2V5h2V3h6v1h2v3h-2v2h-3v2H8v2H2v-1H1z"/><path fill="#ffda79" d="M1 9h4v2H1zm3-3h3v1h1v2H6V8H4zm4-3h3v1h1v2h-2V5H8z"/>',
  horn: '<path fill="#36212a" d="M4 1h11v6h-1v2h-1v2h-2v2H9v1H6v1H2v-1H1v-2H0V9h2v2h3V9h1V7H5V5H4z"/><path fill="#be692d" d="M5 4h9v3h-1v2h-1v2h-2v1H8v1H6v1H2v-2h4v-2h1V8H6V6H5z"/><path fill="#ffdb91" d="M5 4h8v2h-1v2h-1v2H9v1H7V9H6V6H5z"/><path fill="#fff5cb" d="M6 5h3v2H8v2H7V7H6z"/><path fill="#a3bbc9" d="M4 1h11v4H4zM0 9h2v2h2v3H2v-1H1v-1H0z"/><path fill="#eefaff" d="M4 1h11v2H4zM0 9h2v2H0z"/><path fill="#df263a" d="M5 1h9v2H5zM8 4h3v3H8z"/><path fill="#ff8480" d="M6 1h4v1H6zM8 4h1v1H8z"/><path fill="#fbb636" d="M4 12h2v2H4zM7 4h1v3H7zm4 0h1v3h-1z"/>',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">' +
    icons[name] +
    "</svg>"
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => e.insertAdjacentHTML("afterbegin", icon(e.dataset.icon)));
