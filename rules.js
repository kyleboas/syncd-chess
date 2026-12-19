// Chess rules. A position: { b: 64 squares ('wP', 'bK', ... or null; square 0 is a8, 63 is h1),
// t: 0 white / 1 black to move, c: castling rights 'KQkq', ep: en passant square or -1, h: half-move clock }.
(function (root) {
  var N = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var K = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var B = [[-1, -1], [-1, 1], [1, -1], [1, 1]], R = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  function start() {
    var b = [], back = 'RNBQKBNR';
    for (var i = 0; i < 64; i++) b.push(null);
    for (var c = 0; c < 8; c++) { b[c] = 'b' + back[c]; b[8 + c] = 'bP'; b[48 + c] = 'wP'; b[56 + c] = 'w' + back[c]; }
    return { b: b, t: 0, c: 'KQkq', ep: -1, h: 0 };
  }
  function on(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  function side(t) { return t ? 'b' : 'w'; }
  // Is square s attacked by side `by` (0/1)?
  function attacked(b, s, by) {
    var r = s >> 3, c = s & 7, me = side(by), i, j, p;
    var pr = by ? r - 1 : r + 1;
    for (j = -1; j <= 1; j += 2) if (on(pr, c + j) && b[pr * 8 + c + j] === me + 'P') return true;
    for (i = 0; i < 8; i++) {
      if (on(r + N[i][0], c + N[i][1]) && b[(r + N[i][0]) * 8 + c + N[i][1]] === me + 'N') return true;
      if (on(r + K[i][0], c + K[i][1]) && b[(r + K[i][0]) * 8 + c + K[i][1]] === me + 'K') return true;
    }
    function ray(dirs, kinds) {
      for (var d = 0; d < dirs.length; d++) {
        var rr = r + dirs[d][0], cc = c + dirs[d][1];
        while (on(rr, cc)) {
          p = b[rr * 8 + cc];
          if (p) { if (p[0] === me && kinds.indexOf(p[1]) >= 0) return true; break; }
          rr += dirs[d][0]; cc += dirs[d][1];
        }
      }
      return false;
    }
    return ray(B, 'BQ') || ray(R, 'RQ');
  }
  function kingAt(b, t) { return b.indexOf(side(t) + 'K'); }
  function inCheck(pos) { return attacked(pos.b, kingAt(pos.b, pos.t), 1 - pos.t); }
  // Moves that may leave the king in check: { f, t, p (promotion), ep, castle }
  function pseudo(pos) {
    var b = pos.b, me = side(pos.t), out = [], s, r, c, p, i;
    function add(f, t, x) { var m = { f: f, t: t }; for (var k in x) m[k] = x[k]; out.push(m); }
    function addP(f, t, x) {
      if ((t >> 3) === 0 || (t >> 3) === 7) 'QRBN'.split('').forEach(function (q) { add(f, t, { p: q }); });
      else add(f, t, x);
    }
    for (s = 0; s < 64; s++) {
      p = b[s];
      if (!p || p[0] !== me) continue;
      r = s >> 3; c = s & 7;
      if (p[1] === 'P') {
        var d = pos.t ? 1 : -1, home = pos.t ? 1 : 6, f1 = (r + d) * 8 + c;
        if (on(r + d, c) && !b[f1]) {
          addP(s, f1);
          if (r === home && !b[(r + 2 * d) * 8 + c]) add(s, (r + 2 * d) * 8 + c);
        }
        for (i = -1; i <= 1; i += 2) {
          if (!on(r + d, c + i)) continue;
          var t = (r + d) * 8 + c + i;
          if (b[t] && b[t][0] !== me) addP(s, t);
          else if (t === pos.ep) add(s, t, { ep: 1 });
        }
      } else if (p[1] === 'N' || p[1] === 'K') {
        var dirs = p[1] === 'N' ? N : K;
        for (i = 0; i < 8; i++) {
          var rr = r + dirs[i][0], cc = c + dirs[i][1];
          if (on(rr, cc) && (!b[rr * 8 + cc] || b[rr * 8 + cc][0] !== me)) add(s, rr * 8 + cc);
        }
      } else {
        var ds = p[1] === 'B' ? B : p[1] === 'R' ? R : B.concat(R);
        for (i = 0; i < ds.length; i++) {
          var r2 = r + ds[i][0], c2 = c + ds[i][1];
          while (on(r2, c2)) {
            var q = b[r2 * 8 + c2];
            if (q && q[0] === me) break;
            add(s, r2 * 8 + c2);
            if (q) break;
            r2 += ds[i][0]; c2 += ds[i][1];
          }
        }
      }
    }
    // Castling: king and rook unmoved (rights), squares between empty, king not in or through check.
    var row = pos.t ? 0 : 56, opp = 1 - pos.t;
    if (b[row + 4] === me + 'K') {
      if (pos.c.indexOf(pos.t ? 'k' : 'K') >= 0 && b[row + 7] === me + 'R' && !b[row + 5] && !b[row + 6] &&
        !attacked(b, row + 4, opp) && !attacked(b, row + 5, opp) && !attacked(b, row + 6, opp)) add(row + 4, row + 6, { castle: 1 });
      if (pos.c.indexOf(pos.t ? 'q' : 'Q') >= 0 && b[row] === me + 'R' && !b[row + 1] && !b[row + 2] && !b[row + 3] &&
        !attacked(b, row + 4, opp) && !attacked(b, row + 3, opp) && !attacked(b, row + 2, opp)) add(row + 4, row + 2, { castle: 1 });
    }
    return out;
  }
  function apply(pos, m) {
    var b = pos.b.slice(), p = b[m.f], cap = b[m.t], me = side(pos.t);
    b[m.t] = m.p ? me + m.p : p; b[m.f] = null;
    if (m.ep) b[m.t + (pos.t ? -8 : 8)] = null;
    if (m.castle) {
      if (m.t > m.f) { b[m.f + 1] = b[m.f + 3]; b[m.f + 3] = null; } else { b[m.f - 1] = b[m.f - 4]; b[m.f - 4] = null; }
    }
    var c = pos.c;
    function drop(ch) { c = c.replace(ch, ''); }
    if (p[1] === 'K') { drop(pos.t ? 'k' : 'K'); drop(pos.t ? 'q' : 'Q'); }
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(function (x) { if (m.f === x[0] || m.t === x[0]) drop(x[1]); });
    var ep = p[1] === 'P' && Math.abs(m.t - m.f) === 16 ? (m.t + m.f) / 2 : -1;
    return { b: b, t: 1 - pos.t, c: c, ep: ep, h: p[1] === 'P' || cap || m.ep ? 0 : pos.h + 1 };
  }
  function legal(pos) {
    return pseudo(pos).filter(function (m) { var n = apply(pos, m); return !attacked(n.b, kingAt(n.b, pos.t), n.t); });
  }
  function bare(b) {
    var rest = b.filter(function (p) { return p && p[1] !== 'K'; });
    return rest.length === 0 || (rest.length === 1 && (rest[0][1] === 'B' || rest[0][1] === 'N'));
  }
  // null while playing, else { winner: 0/1, why } or { draw: true, why }
  function result(pos) {
    if (!legal(pos).length) return inCheck(pos) ? { winner: 1 - pos.t, why: 'Checkmate' } : { draw: true, why: 'Stalemate' };
    if (pos.h >= 100) return { draw: true, why: '50-move rule' };
    if (bare(pos.b)) return { draw: true, why: 'Not enough pieces to mate' };
    return null;
  }
  // A move from another player: { f, t, p } with squares 0-63. Returns the matching legal move or null.
  function find(pos, d) {
    if (!d || typeof d !== 'object') return null;
    var f = d.f, t = d.t, p = d.p == null ? null : d.p;
    if (f !== (f | 0) || t !== (t | 0) || f < 0 || f > 63 || t < 0 || t > 63) return null;
    if (p !== null && (typeof p !== 'string' || 'QRBN'.indexOf(p) < 0 || p.length !== 1)) return null;
    return legal(pos).filter(function (m) { return m.f === f && m.t === t && (m.p || null) === p; })[0] || null;
  }
  var api = { start: start, legal: legal, apply: apply, inCheck: inCheck, result: result, find: find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Chess = api;
})(this);
