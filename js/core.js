/* TIME LOOP - core.js
   Motor de jogo 2D determinístico (Canvas-ready, sem DOM).
   Física fixa a 60 ticks/seg. As gravações de input reproduzem-se
   exatamente porque a simulação é determinística.
   CORREÇÕES:
   - Salto duplo para jogador e ecos.
   - Reposição dos saltos ao aterrar.
   - Colisão correta com plataformas unidirecionais.
   - Portas sem colisão enquanto o respetivo grupo está aberto.
   - Jogador e sombras podem ativar placas e interruptores.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TLCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TILE = 32, W = 30, H = 17, LW = TILE * W, LH = TILE * H;
  var TICK = 1 / 60, LOOP_TIME = 15.0;
  var GRAV = 0.55, MAXFALL = 12.0, WALK = 3.3;
  var ACC_G = 0.55, ACC_A = 0.35, FRIC_G = 0.75, FRIC_A = 0.97;
  var JUMPV = 11.4, JUMPCUT = 4.0, COYOTE = 6, BUFFER = 6;
  var MAXGHOSTS = 10, MAX_JUMPS = 2;

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function tpx(c) { return c * TILE; }
  function tpy(r) { return r * TILE; }

  // ---------- Construção de níveis ----------
  function buildLevel(def) {
    var L = {
      name: def.name, hint: def.hint || '',
      grid: [], solids: [], oneways: [], doors: [], lasers: [],
      plates: [], switches: [], movers: [], key: null, hasKey: !!def.key,
      exit: null, spawn: null, loopTime: def.loopTime || LOOP_TIME
    };
    var r, c;
    for (r = 0; r < H; r++) {
      L.grid.push(new Array(W));
      for (c = 0; c < W; c++) L.grid[r][c] = 0;
    }
    (def.solids || []).forEach(function (s) {
      for (r = s[1]; r < s[1] + s[3]; r++)
        for (c = s[0]; c < s[0] + s[2]; c++)
          if (r >= 0 && r < H && c >= 0 && c < W) L.grid[r][c] = 1;
    });
    (def.oneways || []).forEach(function (s) {
      L.oneways.push({ x: tpx(s[0]), y: tpy(s[1]), w: s[2] * TILE, h: 8 });
    });
    L.spawn = { x: tpx(def.spawn[0]) + 6, y: tpy(def.spawn[1] + 1) - 28 };
    L.exit = { x: tpx(def.exit[0]) + 4, y: tpy(def.exit[1] - 1) + 2, w: 56, h: 60 };
    (def.doors || []).forEach(function (d) {
      L.doors.push({ x: tpx(d.c) + 4, y: tpy(d.r), w: 24, h: d.h * TILE, g: d.g || 0 });
    });
    (def.lasers || []).forEach(function (l) {
      L.lasers.push({ x: tpx(l.c) + 2, y: tpy(l.r) + 6, w: l.w * TILE - 4, h: (l.h || 1) * TILE - 12, g: l.g || 0, firing: 0 });
    });
    (def.plates || []).forEach(function (p) {
      L.plates.push({ x: tpx(p.c) + 2, y: tpy(p.r) + 24, w: 28, h: 8, g: p.g || 0, echoOnly: !!p.echoOnly });
    });
    (def.switches || []).forEach(function (s) {
      L.switches.push({ x: tpx(s.c) + 4, y: tpy(s.r) + 4, w: 24, h: 28, g: s.g || 0, time: s.time || 3.0, echoOnly: !!s.echoOnly });
    });
    (def.movers || []).forEach(function (m) {
      L.movers.push(mkMover(tpx(m.c), tpy(m.r), m.w * TILE, m.h * TILE, tpx(m.c2), tpy(m.r2), m.speed));
    });
    (def.elevators || []).forEach(function (e) {
      L.movers.push(mkMover(tpx(e.c), tpy(e.r), e.w * TILE, e.h * TILE, tpx(e.c), tpy(e.r2), e.speed));
    });
    if (def.key) L.key = { x: tpx(def.key[0]) + 8, y: tpy(def.key[1]) + 8, w: 16, h: 16, got: false };
    L.orbs = (def.orbs || []).map(function (o) {
      return { x: tpx(o[0]) + 8, y: tpy(o[1]) + 8, w: 16, h: 16, got: false };
    });
    return L;
  }

  function mkMover(x, y, w, h, x2, y2, speed) {
    var dx = x2 - x, dy = y2 - y, len = Math.sqrt(dx * dx + dy * dy) || 1;
    return {
      x: x, y: y, w: w, h: h, x1: x, y1: y, x2: x2, y2: y2,
      ux: dx / len, uy: dy / len, len: len, t: 0, dir: 1,
      speed: speed || 1.2, dx: 0, dy: 0
    };
  }

  function stepMover(m) {
    m.t += m.dir * m.speed / m.len;
    if (m.t >= 1) { m.t = 1; m.dir = -1; }
    if (m.t <= 0) { m.t = 0; m.dir = 1; }
    var nx = m.x1 + (m.x2 - m.x1) * m.t;
    var ny = m.y1 + (m.y2 - m.y1) * m.t;
    m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
  }

  // ---------- Estado do jogo ----------
  function newPlayer(sp) {
    return {
      x: sp.x, y: sp.y, w: 20, h: 28, vx: 0, vy: 0,
      onGround: false, coyote: 0, jbuf: 0,
      jumpsUsed: 0, standingOn: null, dead: false
    };
  }

  function createGame(level) {
    return {
      level: level, tick: 0, time: 0, loopT: 0, loopIndex: 0,
      player: newPlayer(level.spawn), ghosts: [], rec: [],
      groups: {}, keyGot: !level.hasKey, won: false, events: [], orbsGot: 0
    };
  }

  // ---------- Colisões ----------
  function tileSolid(g, c, r) {
    if (c < 0 || c >= W) return true;
    if (r < 0 || r >= H) return false;
    return g.level.grid[r][c] === 1;
  }

  // Uma porta só colide quando o grupo correspondente está fechado.
  function doorClosedAt(g, x, y, w, h) {
    var ds = g.level.doors;
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i];
      if ((g.groups[d.g] || 0) > 0) continue;
      if (rectsOverlap({ x: x, y: y, w: w, h: h }, d)) return d;
    }
    return null;
  }

  function physicsMove(g, e, input) {
    // 1) Transporte por plataforma móvel.
    if (e.standingOn) {
      e.x += e.standingOn.dx;
      e.y += e.standingOn.dy;
    }

    // 2) Movimento horizontal.
    // O eixo analógico controla a velocidade-alvo, sem alterar a física vertical.
    // Se não existir eixo (gravações antigas/teclado externo), usa esquerda/direita.
    var dir = (typeof input.axis === 'number' && isFinite(input.axis))
      ? clamp(input.axis, -1, 1)
      : ((input.right ? 1 : 0) - (input.left ? 1 : 0));
    if (Math.abs(dir) > 0.08) {
      var alvoX = dir * WALK;
      var aceleracaoX = e.onGround ? ACC_G : ACC_A;
      e.vx += clamp(alvoX - e.vx, -aceleracaoX, aceleracaoX);
      e.vx = clamp(e.vx, -WALK, WALK);
    } else {
      e.vx *= (e.onGround ? FRIC_G : FRIC_A);
      if (Math.abs(e.vx) < 0.05) e.vx = 0;
    }

    // 3) Salto com buffer, coyote time e segundo salto no ar.
    if (input.jumpPressed) e.jbuf = BUFFER;
    else if (e.jbuf > 0) e.jbuf--;

    if (e.jbuf > 0) {
      var canGroundJump = e.onGround || e.coyote > 0;
      var canAirJump = !canGroundJump && e.jumpsUsed < MAX_JUMPS;

      if (canGroundJump || canAirJump) {
        e.vy = -JUMPV;
        e.jbuf = 0;
        e.coyote = 0;
        e.onGround = false;
        e.standingOn = null;
        e.jumpsUsed = canGroundJump ? 1 : e.jumpsUsed + 1;
      }
    }

    if (!input.jumpHeld && e.vy < -JUMPCUT) e.vy = -JUMPCUT;

    // 4) Gravidade.
    e.vy += GRAV;
    if (e.vy > MAXFALL) e.vy = MAXFALL;

    // 5) Movimento X e colisão com blocos.
    e.x += e.vx;
    var c0 = Math.floor(e.x / TILE);
    var c1 = Math.floor((e.x + e.w) / TILE);
    var r0 = Math.floor(e.y / TILE);
    var r1 = Math.floor((e.y + e.h - 1) / TILE);
    var c, r;

    for (r = r0; r <= r1; r++) {
      for (c = c0; c <= c1; c++) {
        if (tileSolid(g, c, r)) {
          if (e.vx > 0) e.x = c * TILE - e.w - 0.01;
          else if (e.vx < 0) e.x = (c + 1) * TILE + 0.01;
          e.vx = 0;
          c0 = Math.floor(e.x / TILE);
          c1 = Math.floor((e.x + e.w) / TILE);
        }
      }
    }

    var d = doorClosedAt(g, e.x, e.y, e.w, e.h);
    if (d) {
      if (e.vx > 0 || e.x + e.w / 2 < d.x + d.w / 2) e.x = d.x - e.w - 0.01;
      else e.x = d.x + d.w + 0.01;
      e.vx = 0;
    }

    // 6) Movimento Y e colisão vertical.
    var prevBottom = e.y + e.h;
    e.y += e.vy;
    var wasGround = e.onGround;
    e.onGround = false;
    e.standingOn = null;
    if (e.coyote > 0) e.coyote--;

    c0 = Math.floor(e.x / TILE);
    c1 = Math.floor((e.x + e.w - 1) / TILE);
    r0 = Math.floor(e.y / TILE);
    r1 = Math.floor((e.y + e.h) / TILE);

    for (r = r0; r <= r1; r++) {
      for (c = c0; c <= c1; c++) {
        var solid = tileSolid(g, c, r);
        var oneway = false;

        // A plataforma unidirecional só atua na sua própria linha
        // e apenas quando a personagem está a cair sobre ela.
        if (!solid && e.vy >= 0) {
          var top = r * TILE;
          for (var k = 0; k < g.level.oneways.length; k++) {
            var ow = g.level.oneways[k];
            if (Math.abs(ow.y - top) < 0.01 &&
                e.x < ow.x + ow.w && e.x + e.w > ow.x &&
                prevBottom <= ow.y + 0.6) {
              oneway = true;
              break;
            }
          }
        }

        if (solid || oneway) {
          if (e.vy > 0) {
            e.y = r * TILE - e.h;
            e.vy = 0;
            e.onGround = true;
            e.coyote = COYOTE;
            e.jumpsUsed = 0;
          } else if (e.vy < 0 && solid) {
            e.y = (r + 1) * TILE + 0.01;
            e.vy = 0;
          }
        }
      }
    }

    // Plataformas móveis: pisáveis por cima.
    var ms = g.level.movers;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (e.vy >= 0 && e.x < m.x + m.w && e.x + e.w > m.x &&
          prevBottom <= m.y + Math.max(2, m.dy + 1) &&
          e.y + e.h >= m.y - 0.5 && e.y + e.h <= m.y + m.h + 8) {
        if (e.y + e.h > m.y + 2 || e.vy > 0 || wasGround) {
          e.y = m.y - e.h;
          e.vy = 0;
          e.onGround = true;
          e.coyote = COYOTE;
          e.jumpsUsed = 0;
          e.standingOn = m;
        }
      }
    }

    // Se uma porta fechar sobre a entidade, empurra-a para cima.
    d = doorClosedAt(g, e.x, e.y, e.w, e.h);
    if (d) {
      e.y = d.y - e.h - 0.01;
      e.vy = 0;
      e.onGround = true;
      e.coyote = COYOTE;
      e.jumpsUsed = 0;
    }
  }

  function stepGame(g, input) {
    var ev = { died: false, loopReset: false, win: false, keyGot: false };
    if (g.won) return ev;
    var lvl = g.level;

    // Grupos (portas/lasers ligados a placas/interruptores).
    for (var k in g.groups) {
      if (Object.prototype.hasOwnProperty.call(g.groups, k) && g.groups[k] > 0) g.groups[k]--;
    }

    // Plataformas móveis primeiro.
    for (var i = 0; i < lvl.movers.length; i++) stepMover(lvl.movers[i]);

    // Ecos: reproduzem os inputs gravados, incluindo o segundo salto.
    for (i = 0; i < g.ghosts.length; i++) {
      var gh = g.ghosts[i];
      if (gh.cursor < gh.inputs.length) {
        var inp = unpack(gh.inputs[gh.cursor++]);
        physicsMove(g, gh.ent, inp);
        gh.done = gh.cursor >= gh.inputs.length;
      } else gh.done = true;
    }

    // Jogador.
    var pin = {
      left: !!input.left,
      right: !!input.right,
      axis: (typeof input.axis === 'number' && isFinite(input.axis)) ? clamp(input.axis, -1, 1) : undefined,
      jumpHeld: !!input.jumpHeld,
      jumpPressed: !!input.jumpPressed
    };
    physicsMove(g, g.player, pin);
    g.rec.push(pack(input));

    // Placas e interruptores: jogador e todas as sombras podem ativá-los.
    var ents = [g.player];
    for (i = 0; i < g.ghosts.length; i++) ents.push(g.ghosts[i].ent);
    var pressed = {};

    for (i = 0; i < lvl.plates.length; i++) {
      var p = lvl.plates[i];
      var platePressed = false;

      for (var j = 0; j < ents.length; j++) {
        // Não ignorar o jogador: todos os intervenientes podem ativar a placa.
        if (rectsOverlap(ents[j], p)) {
          platePressed = true;
          break;
        }
      }

      p.pressed = platePressed;
      if (platePressed) pressed[p.g] = true;
    }

    for (i = 0; i < lvl.switches.length; i++) {
      var s = lvl.switches[i];

      for (j = 0; j < ents.length; j++) {
        // Não ignorar o jogador: jogador e sombras ativam o interruptor.
        if (rectsOverlap(ents[j], s)) {
          g.groups[s.g] = Math.round(s.time * 60);
          break;
        }
      }
    }

    // A placa mantém o grupo ativo enquanto estiver ocupada.
    // Dois ticks compensam a redução dos grupos no início do tick.
    for (var grp in pressed) {
      if (Object.prototype.hasOwnProperty.call(pressed, grp) && pressed[grp]) {
        g.groups[grp] = Math.max(g.groups[grp] || 0, 2);
      }
    }

    // Armadilhas laser: só disparam quando detetam o jogador a aproximar-se.
    // O botão/placa do grupo desativa completamente a armadilha.
    var pl = g.player;
    if (pl.y > LH + 40) ev.died = true;
    if (!ev.died) {
      for (i = 0; i < lvl.lasers.length; i++) {
        var lz = lvl.lasers[i];
        var disabled = g.groups[lz.g] > 0;
        var floorZone = pl.y + pl.h > lz.y && pl.y < lz.y + lz.h + 24;
        var sensor = {
          x: lz.x - 30, y: 0,
          w: lz.w + 60, h: LH
        };
        if (disabled) {
          lz.firing = 0;
        } else {
          if (floorZone && rectsOverlap(pl, sensor)) lz.firing = 18;
          else if (lz.firing > 0) lz.firing--;
        }
        // Quando dispara, o feixe sobe desde a torreta até ao topo.
        // A zona de dano é a coluna inteira, não apenas a caixa junto ao chão.
        if (lz.firing > 0) {
          var beam = { x: lz.x, y: 0, w: lz.w, h: lz.y + lz.h };
          if (rectsOverlap(pl, beam)) {
            ev.died = true;
            break;
          }
        }
      }
    }

    // Chave.
    if (!ev.died && lvl.key && !lvl.key.got && rectsOverlap(pl, lvl.key)) {
      lvl.key.got = true;
      g.keyGot = true;
      ev.keyGot = true;
    }

    // Colecionáveis.
    if (!ev.died) {
      for (i = 0; i < lvl.orbs.length; i++) {
        var ob = lvl.orbs[i];
        if (!ob.got && rectsOverlap(pl, ob)) {
          ob.got = true;
          g.orbsGot++;
        }
      }
    }

    // Saída.
    if (!ev.died && g.keyGot && rectsOverlap(pl, lvl.exit)) ev.win = true;

    g.tick++;
    g.time += TICK;
    g.loopT += TICK;

    if (ev.win) {
      g.won = true;
      return ev;
    }

    if (ev.died || g.loopT >= lvl.loopTime) {
      // Grava a tentativa como eco (mínimo 5 ticks).
      if (g.rec.length >= 5) {
        g.ghosts.push({
          inputs: g.rec, cursor: 0,
          ent: newPlayer(lvl.spawn), done: false
        });
        if (g.ghosts.length > MAXGHOSTS) g.ghosts.shift();
      }

      g.rec = [];
      g.player = newPlayer(lvl.spawn);
      g.loopT = 0;
      g.loopIndex++;
      g.groups = {};

      for (i = 0; i < lvl.movers.length; i++) {
        var mv = lvl.movers[i];
        mv.t = 0; mv.dir = 1;
        mv.x = mv.x1; mv.y = mv.y1;
        mv.dx = 0; mv.dy = 0;
      }
      ev.loopReset = true;
    }
    return ev;
  }

  function pack(i) {
    var flags = (i.left ? 1 : 0) |
      (i.right ? 2 : 0) |
      (i.jumpHeld ? 4 : 0) |
      (i.jumpPressed ? 8 : 0);
    // Formato numérico mantém compatibilidade: bits 0-3 são os antigos;
    // bit 12 identifica eixo analógico e bits 4-11 guardam o eixo quantizado.
    var axis = (typeof i.axis === 'number' && isFinite(i.axis))
      ? clamp(i.axis, -1, 1)
      : ((i.right ? 1 : 0) - (i.left ? 1 : 0));
    var quantizado = Math.round(axis * 127) + 127;
    return flags | (quantizado << 4) | 4096;
  }

  function unpack(v) {
    var out = {
      left: !!(v & 1),
      right: !!(v & 2),
      jumpHeld: !!(v & 4),
      jumpPressed: !!(v & 8)
    };
    // Inteiros antigos (0-15) continuam a reproduzir-se sem qualquer conversão.
    if ((v & 4096) !== 0) out.axis = (((v >> 4) & 255) - 127) / 127;
    return out;
  }

  function resetLevel(g) {
    var lvl = g.level;
    lvl.movers.forEach(function (m) {
      m.t = 0; m.dir = 1;
      m.x = m.x1; m.y = m.y1;
      m.dx = 0; m.dy = 0;
    });
    if (lvl.key) lvl.key.got = false;
    return createGame(lvl);
  }

  return {
    TILE: TILE, W: W, H: H, LW: LW, LH: LH,
    TICK: TICK, LOOP_TIME: LOOP_TIME,
    buildLevel: buildLevel, createGame: createGame,
    stepGame: stepGame, resetLevel: resetLevel,
    rectsOverlap: rectsOverlap, pack: pack, unpack: unpack
  };
});
