(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./river.js"));
  else { root.Rooms = make(root.River); root.Rooms.start(); }
})(this, function (River) {
  var K = River.kit, f = K.f, rad = K.rad, mix = K.mix, mix3 = K.mix3, visit = K.visit, wrap = K.wrap, clamp = K.clamp, joint = K.joint, arm = K.arm, flat = K.flat, elbow = K.elbow, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  var UP = 29.4, LOW = 27;

  function face(E, k, who, o) {
    E.s("head-" + who);
    E.g(k + "-eye", "translate(" + f(11.3 + (o.look || 0)) + " " + f(-21.3 + (o.low || 0)) + ") scale(1 " + f(Math.max(0.12, 1 - o.blink)) + ")", function () { E.s("eye"); });
    E.g(k + "-say", "", function () { E.s("speak-" + who); }, !o.talk);
    E.g(k + "-smile", "", function () { E.s("smile-" + who); }, !!o.talk);
  }
  var S1 = [13.5, 112.5, 13], S2 = [-14, 113, 13];
  function sitter(E, k, who, o) {
    var near;
    E.s("legs-" + who);
    E.g(k + "-up", "rotate(" + f(o.lean) + " 8 -52)", function () {
      E.s("torso-" + who);
      function side(n, S, w, h, to, line) {
        arm(E, k + "-arm" + n, who + ".top", flat(S), flat(elbow(S, w, 28.5, 27, to)), flat(w), { hands: h.names.map(function (x) { return x + "-" + who; }), show: h.show, thumb: h.thumb, body: K.CHEST, exact: true, line: who + (h.plain ? ".top" : ".fold"), under: n === 2 });
      }
      side(2, S2, o.far, o.farHand, [-0.3, -1, -0.45]);
      if (!o.over) side(1, S1, o.near, o.nearHand, [0.45, -1, -0.4]);
      E.g(k + "-head", "translate(9.5 -115) rotate(" + f(o.nod) + ") scale(.86)", function () {
        E.s("head-" + who);
        E.g(k + "-face", "translate(" + f(o.face[0]) + " " + f(o.face[1]) + ")", function () {
          E.s("face-" + who);
          E.g(k + "-eye", "translate(" + f(o.look[0]) + " " + f(-19.8 + o.look[1]) + ") scale(1 " + f(Math.max(0.12, 1 - o.blink)) + ")", function () { E.s("eyes-" + who); });
          E.g(k + "-say", "", function () { E.s("speak-" + who); }, !o.talk);
          E.g(k + "-smile", "", function () { E.s("smile-" + who); }, !!o.talk);
        });
        E.g(k + "-hair", "translate(" + f(0.2 * o.face[0]) + " " + f(0.35 * o.face[1]) + ")", function () { E.s("hair-" + who); });
      });
      if (o.over) near = side;
    });
    if (near) { E.s(o.over); E.g(k + "-up2", "rotate(" + f(o.lean) + " 8 -52)", function () { near(1, S1, o.near, o.nearHand, [0.6, -1, -0.5]); }); }
  }
  var K3 = 1.75, YS = sin(rad(47)), YC = cos(rad(47)), PS = sin(rad(12));
  function along(a) { return "translate(" + f(-YC * a) + " " + f(PS * YS * a) + ")"; }

  function layers(E, kind, q) {
    if (kind === "home") return {
      artist: function () {
        E.g("a", "translate(166 452) scale(1.7)", function () {
          var o = q.artist, A1 = [-3, -101.5], A2 = [3.5, -101];
          E.s("desk-far"); E.s("chair"); E.s("legs-art"); E.s("desk");
          E.g("a-scr", "translate(0 " + f(o.scr) + ")", function () { E.s("scr-head"); E.g("a-scr-say", "", function () { E.s("scr-say"); }, !o.hers); E.g("a-scr-smile", "", function () { E.s("scr-smile"); }, !!o.hers); });
          E.g("a-behind", "rotate(" + f(o.lean) + " 0 -58)", function () { arm(E, "a-arm2", "art.top2", A2, joint(A2, o.far, 28, 27), o.far, { hands: ["rest-art"], thumb: -1 }); });
          E.g("a-up", "rotate(" + f(o.lean) + " 0 -58)", function () {
            E.s("torso-art");
            arm(E, "a-arm1", "art.top", A1, joint(A1, o.near, 29, 27), o.near, { hands: ["rest-art", "open-art"], show: o.g > 0.4 ? 1 : 0, thumb: 1, body: K.SEAT, exact: true, line: "art.fold" });
            E.g("a-head", "translate(-.5 -114.5) rotate(" + f(o.nod) + ") scale(.86)", function () { face(E, "a", "art", o); });
          });
        });
      }
    };
    if (kind === "office") return {
      couple: function () {
        E.g("c", "translate(530 424) scale(-" + K3 + " " + K3 + ")", function () {
          E.s("sofa");
          E.g("c2", along(-33), function () { sitter(E, "s", "she", q.she); });
          E.g("c1", along(34), function () { sitter(E, "h", "he", q.he); });
          E.s("sofa-near");
        });
      },
      therapist: function () {
        E.g("t", "translate(176 432) scale(" + K3 + ")", function () { E.s("chair34"); sitter(E, "t", "ther", q.ther); });
      }
    };
    return {
      family: function () {
        var k = 1.85;
        E.g("f", "translate(150 452) scale(" + k + ")", function () {
          var d = q.dad, g = q.girl, A1 = [-1.5, -144], A2 = [2.5, -144], KID = 0.64, GX = 85, down = 44;
          var J = [GX - g.meet[0] * KID, g.meet[1] * KID], a = rad(-d.lean), jx = J[0] - 6.5, jy = J[1] + 3.2 - down + 97;
          var w = [jx * cos(a) - jy * sin(a), jx * sin(a) + jy * cos(a) - 97], v = [g.meet[0] - 5, g.meet[1] - 3];
          E.g("d-behind", "translate(0 " + down + ") rotate(" + f(d.lean) + " 0 -97)", function () {
            arm(E, "d-arm2", "dad.top2", A2, joint(A2, w, UP, LOW), w, { hands: ["hold-dad"] });
          });
          E.g("g", "translate(" + GX + " 0) scale(-" + KID + " " + KID + ")", function () {
            arm(E, "g-arm2", "girl.top2", A2, joint(A2, v, UP, LOW), v, { hands: ["hold-girl"] });
          });
          E.s("legs-dad-far"); E.s("legs-dad-near");
          E.g("d-up", "translate(0 " + down + ") rotate(" + f(d.lean) + " 0 -97)", function () {
            E.s("torso-dad");
            var n = [mix(25, w[0] - 3.5, d.g), mix(-106, w[1] - 4.5, d.g) - 5 * sin(PI * d.g)];
            arm(E, "d-arm1", "dad.top", A1, joint(A1, n, UP, LOW), n, { hands: ["rest-dad"], thumb: 1, body: K.STAND, exact: true, line: "dad.fold" });
            E.g("d-head", "translate(-.5 -157.5) rotate(" + f(d.nod) + ") scale(.86)", function () { face(E, "d", "dad", d); });
          });
          E.g("g2", "translate(" + GX + " 0) scale(-" + KID + " " + KID + ")", function () {
            E.s("legs-girl");
            E.g("g-up", "rotate(" + f(g.lean) + " 0 -97)", function () {
              E.s("torso-girl");
              arm(E, "g-arm1", "girl.top", A1, joint(A1, g.near, UP, LOW), g.near, { hands: ["walk-girl", "open-girl"], show: g.g > 0.4 ? 1 : 0, thumb: 1, body: K.STAND, exact: true, line: "girl.fold" });
              E.g("g-head", "translate(-.5 -153.5) rotate(" + f(g.nod) + ") scale(1.2)", function () { face(E, "g", "girl", g); });
            });
          });
        });
      }
    };
  }

  function hand(names, show, thumb) { return { names: names, show: show || 0, thumb: thumb || 1 }; }
  var L = 26;
  function up(t, from, rise, hold, down) { return visit(wrap(t - from, L), rise, hold, down); }
  function wave(t, n, o) { return sin(2 * PI * n * t / L + (o || 0)); }
  function says(t, from, to) { var u = wrap(t - from, L); return u < wrap(to - from, L) && wave(t, 37) + wave(t, 22, 1) > -0.45; }
  function nods(t, at) { return at.reduce(function (s, a) { return s + up(t, a, 0.4, 0.05, 0.55); }, 0); }
  function blinks(t, o) { var u = wrap(t + o, L / 6); return u < 0.2 ? sin(PI * u / 0.2) : 0; }
  function moving(kind, t) {
    var a, b, c;
    t = wrap(t, L);
    if (kind === "home") {
      a = up(t, 19.4, 1.5, 10.3, 1.6);
      return { artist: {
        g: a, lean: 3 + 0.5 * wave(t, 5) + 1.2 * (1 - a), nod: 9 + 1.6 * wave(t, 11) * a + 5 * nods(t, [8.6, 9.8, 14.6]), low: 0.8, blink: blinks(t, 1.2),
        near: [mix(43, 27, a) + a * (1.8 * wave(t, 12) + 0.8 * wave(t, 19)), mix(-85, -96, a) - 7 * sin(PI * a) * (1 - a) + a * 3 * wave(t, 12, 1)], far: [45, -91],
        talk: says(t, 19.8, 5.2), hers: says(t, 7.4, 18.4), scr: 0.7 * nods(t, [2.2, 3.4, 23]) + 0.25 * wave(t, 6)
      } };
    }
    if (kind === "office") {
      a = up(t, 22.6, 1.4, 5, 1.5); b = up(t, 8, 1.4, 3.6, 1.5); c = up(t, 15, 1.3, 3.6, 1.5);
      return {
        she: { lean: 1 + 0.5 * wave(t, 4), nod: 1 + 1.4 * wave(t, 10) * a + 5 * nods(t, [11.6, 18.2]), blink: blinks(t, 0.4), talk: says(t, 22.9, 2.9),
          near: mix3(mix3([11, 71, 42], [23, 71, 37], c), [12 + 1.2 * wave(t, 11), 93 + 1.8 * wave(t, 13, 1), 44], a), far: [-7, 70, 40], nearHand: hand(["rest", "open"], a > 0.45 ? 1 : 0, 1), farHand: { names: ["rest"], show: 0, thumb: -1, plain: 1 },
          face: [0.2 - 2 * c, 0], look: [-0.7 * c, 0] },
        he: { lean: 0.4 * wave(t, 5, 2), nod: 1 + 1.3 * wave(t, 11, 1) * c + 5 * nods(t, [1.4, 10.4, 12.6]), blink: blinks(t, 2.1), talk: says(t, 15.3, 20.2),
          near: [9, 70, 38], far: mix3([-8, 70, 40], [-33, 75, 34], c).map(function (v, i) { return v + (i === 1 ? 9 * sin(PI * c) : 0); }), nearHand: hand(["rest"]), farHand: hand(["rest"], 0, -1),
          face: [0.2 + 0.5 * c, 0], look: [0.3 * c, 0] },
        ther: { over: "chair34-near", lean: 2 + 0.4 * wave(t, 4, 1) + 1.5 * b, nod: 2 + 1.3 * wave(t, 9) * b + 5 * nods(t, [2, 4.6, 17, 21]), blink: blinks(t, 3.2), talk: says(t, 8.3, 13.2),
          near: [31, 78, 31], far: mix3([-7, 70, 40], [-15 + 1.5 * wave(t, 10), 90 + 2 * wave(t, 13), 47], b), nearHand: hand(["rest"]), farHand: hand(["rest", "open"], b > 0.45 ? 1 : 0, b > 0.45 ? 1 : -1),
          face: [0.2, 0], look: [0, 0] }
      };
    }
    a = up(t, 21.2, 1.4, 10, 1.5); b = up(t, 10.4, 1.4, 3.2, 1.5);
    return {
      dad: { lean: 8 + 0.4 * wave(t, 4), nod: 5 + 1.4 * wave(t, 10) * b + 5 * nods(t, [3, 4.2, 18]), g: b, blink: blinks(t, 0.9), talk: says(t, 10.7, 15.2) },
      girl: { lean: 0.6 * wave(t, 6), nod: -9 + 2 * wave(t, 12) * a + 6 * nods(t, [12.8, 14]), g: a, meet: [48, -117 + 2 * wave(t, 8) * a], blink: blinks(t, 2.7), talk: says(t, 21.6, 6.8),
        near: [mix(4, 22, a) + 4 * sin(PI * a) + a * 1.6 * wave(t, 14), mix(-89, -130, a) + a * 1.8 * wave(t, 12)] }
    };
  }
  return {
    kinds: ["home", "office", "child"], layers: layers, moving: moving, still: function (k) { return moving(k, 0); }, live: [],
    start: function () {
      var me = this;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      Array.prototype.forEach.call(document.querySelectorAll("svg[data-room]"), function (s) { me.live.push(River.run(s, s.getAttribute("data-room"), me)); });
    }
  };
});
