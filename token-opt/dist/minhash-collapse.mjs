var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/alea.js
var require_alea = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/alea.js"(exports, module) {
    (function(global2, module2, define2) {
      function Alea(seed) {
        var me = this, mash = Mash();
        me.next = function() {
          var t = 2091639 * me.s0 + me.c * 23283064365386963e-26;
          me.s0 = me.s1;
          me.s1 = me.s2;
          return me.s2 = t - (me.c = t | 0);
        };
        me.c = 1;
        me.s0 = mash(" ");
        me.s1 = mash(" ");
        me.s2 = mash(" ");
        me.s0 -= mash(seed);
        if (me.s0 < 0) {
          me.s0 += 1;
        }
        me.s1 -= mash(seed);
        if (me.s1 < 0) {
          me.s1 += 1;
        }
        me.s2 -= mash(seed);
        if (me.s2 < 0) {
          me.s2 += 1;
        }
        mash = null;
      }
      function copy(f, t) {
        t.c = f.c;
        t.s0 = f.s0;
        t.s1 = f.s1;
        t.s2 = f.s2;
        return t;
      }
      function impl(seed, opts) {
        var xg = new Alea(seed), state = opts && opts.state, prng = xg.next;
        prng.int32 = function() {
          return xg.next() * 4294967296 | 0;
        };
        prng.double = function() {
          return prng() + (prng() * 2097152 | 0) * 11102230246251565e-32;
        };
        prng.quick = prng;
        if (state) {
          if (typeof state == "object") copy(state, xg);
          prng.state = function() {
            return copy(xg, {});
          };
        }
        return prng;
      }
      function Mash() {
        var n = 4022871197;
        var mash = function(data) {
          data = String(data);
          for (var i = 0; i < data.length; i++) {
            n += data.charCodeAt(i);
            var h = 0.02519603282416938 * n;
            n = h >>> 0;
            h -= n;
            h *= n;
            n = h >>> 0;
            h -= n;
            n += h * 4294967296;
          }
          return (n >>> 0) * 23283064365386963e-26;
        };
        return mash;
      }
      if (module2 && module2.exports) {
        module2.exports = impl;
      } else if (define2 && define2.amd) {
        define2(function() {
          return impl;
        });
      } else {
        this.alea = impl;
      }
    })(
      exports,
      typeof module == "object" && module,
      // present in node.js
      typeof define == "function" && define
      // present with an AMD loader
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xor128.js
var require_xor128 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xor128.js"(exports, module) {
    (function(global2, module2, define2) {
      function XorGen(seed) {
        var me = this, strseed = "";
        me.x = 0;
        me.y = 0;
        me.z = 0;
        me.w = 0;
        me.next = function() {
          var t = me.x ^ me.x << 11;
          me.x = me.y;
          me.y = me.z;
          me.z = me.w;
          return me.w ^= me.w >>> 19 ^ t ^ t >>> 8;
        };
        if (seed === (seed | 0)) {
          me.x = seed;
        } else {
          strseed += seed;
        }
        for (var k = 0; k < strseed.length + 64; k++) {
          me.x ^= strseed.charCodeAt(k) | 0;
          me.next();
        }
      }
      function copy(f, t) {
        t.x = f.x;
        t.y = f.y;
        t.z = f.z;
        t.w = f.w;
        return t;
      }
      function impl(seed, opts) {
        var xg = new XorGen(seed), state = opts && opts.state, prng = function() {
          return (xg.next() >>> 0) / 4294967296;
        };
        prng.double = function() {
          do {
            var top = xg.next() >>> 11, bot = (xg.next() >>> 0) / 4294967296, result = (top + bot) / (1 << 21);
          } while (result === 0);
          return result;
        };
        prng.int32 = xg.next;
        prng.quick = prng;
        if (state) {
          if (typeof state == "object") copy(state, xg);
          prng.state = function() {
            return copy(xg, {});
          };
        }
        return prng;
      }
      if (module2 && module2.exports) {
        module2.exports = impl;
      } else if (define2 && define2.amd) {
        define2(function() {
          return impl;
        });
      } else {
        this.xor128 = impl;
      }
    })(
      exports,
      typeof module == "object" && module,
      // present in node.js
      typeof define == "function" && define
      // present with an AMD loader
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xorwow.js
var require_xorwow = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xorwow.js"(exports, module) {
    (function(global2, module2, define2) {
      function XorGen(seed) {
        var me = this, strseed = "";
        me.next = function() {
          var t = me.x ^ me.x >>> 2;
          me.x = me.y;
          me.y = me.z;
          me.z = me.w;
          me.w = me.v;
          return (me.d = me.d + 362437 | 0) + (me.v = me.v ^ me.v << 4 ^ (t ^ t << 1)) | 0;
        };
        me.x = 0;
        me.y = 0;
        me.z = 0;
        me.w = 0;
        me.v = 0;
        if (seed === (seed | 0)) {
          me.x = seed;
        } else {
          strseed += seed;
        }
        for (var k = 0; k < strseed.length + 64; k++) {
          me.x ^= strseed.charCodeAt(k) | 0;
          if (k == strseed.length) {
            me.d = me.x << 10 ^ me.x >>> 4;
          }
          me.next();
        }
      }
      function copy(f, t) {
        t.x = f.x;
        t.y = f.y;
        t.z = f.z;
        t.w = f.w;
        t.v = f.v;
        t.d = f.d;
        return t;
      }
      function impl(seed, opts) {
        var xg = new XorGen(seed), state = opts && opts.state, prng = function() {
          return (xg.next() >>> 0) / 4294967296;
        };
        prng.double = function() {
          do {
            var top = xg.next() >>> 11, bot = (xg.next() >>> 0) / 4294967296, result = (top + bot) / (1 << 21);
          } while (result === 0);
          return result;
        };
        prng.int32 = xg.next;
        prng.quick = prng;
        if (state) {
          if (typeof state == "object") copy(state, xg);
          prng.state = function() {
            return copy(xg, {});
          };
        }
        return prng;
      }
      if (module2 && module2.exports) {
        module2.exports = impl;
      } else if (define2 && define2.amd) {
        define2(function() {
          return impl;
        });
      } else {
        this.xorwow = impl;
      }
    })(
      exports,
      typeof module == "object" && module,
      // present in node.js
      typeof define == "function" && define
      // present with an AMD loader
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xorshift7.js
var require_xorshift7 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xorshift7.js"(exports, module) {
    (function(global2, module2, define2) {
      function XorGen(seed) {
        var me = this;
        me.next = function() {
          var X = me.x, i = me.i, t, v, w;
          t = X[i];
          t ^= t >>> 7;
          v = t ^ t << 24;
          t = X[i + 1 & 7];
          v ^= t ^ t >>> 10;
          t = X[i + 3 & 7];
          v ^= t ^ t >>> 3;
          t = X[i + 4 & 7];
          v ^= t ^ t << 7;
          t = X[i + 7 & 7];
          t = t ^ t << 13;
          v ^= t ^ t << 9;
          X[i] = v;
          me.i = i + 1 & 7;
          return v;
        };
        function init(me2, seed2) {
          var j, w, X = [];
          if (seed2 === (seed2 | 0)) {
            w = X[0] = seed2;
          } else {
            seed2 = "" + seed2;
            for (j = 0; j < seed2.length; ++j) {
              X[j & 7] = X[j & 7] << 15 ^ seed2.charCodeAt(j) + X[j + 1 & 7] << 13;
            }
          }
          while (X.length < 8) X.push(0);
          for (j = 0; j < 8 && X[j] === 0; ++j) ;
          if (j == 8) w = X[7] = -1;
          else w = X[j];
          me2.x = X;
          me2.i = 0;
          for (j = 256; j > 0; --j) {
            me2.next();
          }
        }
        init(me, seed);
      }
      function copy(f, t) {
        t.x = f.x.slice();
        t.i = f.i;
        return t;
      }
      function impl(seed, opts) {
        if (seed == null) seed = +/* @__PURE__ */ new Date();
        var xg = new XorGen(seed), state = opts && opts.state, prng = function() {
          return (xg.next() >>> 0) / 4294967296;
        };
        prng.double = function() {
          do {
            var top = xg.next() >>> 11, bot = (xg.next() >>> 0) / 4294967296, result = (top + bot) / (1 << 21);
          } while (result === 0);
          return result;
        };
        prng.int32 = xg.next;
        prng.quick = prng;
        if (state) {
          if (state.x) copy(state, xg);
          prng.state = function() {
            return copy(xg, {});
          };
        }
        return prng;
      }
      if (module2 && module2.exports) {
        module2.exports = impl;
      } else if (define2 && define2.amd) {
        define2(function() {
          return impl;
        });
      } else {
        this.xorshift7 = impl;
      }
    })(
      exports,
      typeof module == "object" && module,
      // present in node.js
      typeof define == "function" && define
      // present with an AMD loader
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xor4096.js
var require_xor4096 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/xor4096.js"(exports, module) {
    (function(global2, module2, define2) {
      function XorGen(seed) {
        var me = this;
        me.next = function() {
          var w = me.w, X = me.X, i = me.i, t, v;
          me.w = w = w + 1640531527 | 0;
          v = X[i + 34 & 127];
          t = X[i = i + 1 & 127];
          v ^= v << 13;
          t ^= t << 17;
          v ^= v >>> 15;
          t ^= t >>> 12;
          v = X[i] = v ^ t;
          me.i = i;
          return v + (w ^ w >>> 16) | 0;
        };
        function init(me2, seed2) {
          var t, v, i, j, w, X = [], limit = 128;
          if (seed2 === (seed2 | 0)) {
            v = seed2;
            seed2 = null;
          } else {
            seed2 = seed2 + "\0";
            v = 0;
            limit = Math.max(limit, seed2.length);
          }
          for (i = 0, j = -32; j < limit; ++j) {
            if (seed2) v ^= seed2.charCodeAt((j + 32) % seed2.length);
            if (j === 0) w = v;
            v ^= v << 10;
            v ^= v >>> 15;
            v ^= v << 4;
            v ^= v >>> 13;
            if (j >= 0) {
              w = w + 1640531527 | 0;
              t = X[j & 127] ^= v + w;
              i = 0 == t ? i + 1 : 0;
            }
          }
          if (i >= 128) {
            X[(seed2 && seed2.length || 0) & 127] = -1;
          }
          i = 127;
          for (j = 4 * 128; j > 0; --j) {
            v = X[i + 34 & 127];
            t = X[i = i + 1 & 127];
            v ^= v << 13;
            t ^= t << 17;
            v ^= v >>> 15;
            t ^= t >>> 12;
            X[i] = v ^ t;
          }
          me2.w = w;
          me2.X = X;
          me2.i = i;
        }
        init(me, seed);
      }
      function copy(f, t) {
        t.i = f.i;
        t.w = f.w;
        t.X = f.X.slice();
        return t;
      }
      ;
      function impl(seed, opts) {
        if (seed == null) seed = +/* @__PURE__ */ new Date();
        var xg = new XorGen(seed), state = opts && opts.state, prng = function() {
          return (xg.next() >>> 0) / 4294967296;
        };
        prng.double = function() {
          do {
            var top = xg.next() >>> 11, bot = (xg.next() >>> 0) / 4294967296, result = (top + bot) / (1 << 21);
          } while (result === 0);
          return result;
        };
        prng.int32 = xg.next;
        prng.quick = prng;
        if (state) {
          if (state.X) copy(state, xg);
          prng.state = function() {
            return copy(xg, {});
          };
        }
        return prng;
      }
      if (module2 && module2.exports) {
        module2.exports = impl;
      } else if (define2 && define2.amd) {
        define2(function() {
          return impl;
        });
      } else {
        this.xor4096 = impl;
      }
    })(
      exports,
      // window object or global
      typeof module == "object" && module,
      // present in node.js
      typeof define == "function" && define
      // present with an AMD loader
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/tychei.js
var require_tychei = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/lib/tychei.js"(exports, module) {
    (function(global2, module2, define2) {
      function XorGen(seed) {
        var me = this, strseed = "";
        me.next = function() {
          var b = me.b, c = me.c, d = me.d, a = me.a;
          b = b << 25 ^ b >>> 7 ^ c;
          c = c - d | 0;
          d = d << 24 ^ d >>> 8 ^ a;
          a = a - b | 0;
          me.b = b = b << 20 ^ b >>> 12 ^ c;
          me.c = c = c - d | 0;
          me.d = d << 16 ^ c >>> 16 ^ a;
          return me.a = a - b | 0;
        };
        me.a = 0;
        me.b = 0;
        me.c = 2654435769 | 0;
        me.d = 1367130551;
        if (seed === Math.floor(seed)) {
          me.a = seed / 4294967296 | 0;
          me.b = seed | 0;
        } else {
          strseed += seed;
        }
        for (var k = 0; k < strseed.length + 20; k++) {
          me.b ^= strseed.charCodeAt(k) | 0;
          me.next();
        }
      }
      function copy(f, t) {
        t.a = f.a;
        t.b = f.b;
        t.c = f.c;
        t.d = f.d;
        return t;
      }
      ;
      function impl(seed, opts) {
        var xg = new XorGen(seed), state = opts && opts.state, prng = function() {
          return (xg.next() >>> 0) / 4294967296;
        };
        prng.double = function() {
          do {
            var top = xg.next() >>> 11, bot = (xg.next() >>> 0) / 4294967296, result = (top + bot) / (1 << 21);
          } while (result === 0);
          return result;
        };
        prng.int32 = xg.next;
        prng.quick = prng;
        if (state) {
          if (typeof state == "object") copy(state, xg);
          prng.state = function() {
            return copy(xg, {});
          };
        }
        return prng;
      }
      if (module2 && module2.exports) {
        module2.exports = impl;
      } else if (define2 && define2.amd) {
        define2(function() {
          return impl;
        });
      } else {
        this.tychei = impl;
      }
    })(
      exports,
      typeof module == "object" && module,
      // present in node.js
      typeof define == "function" && define
      // present with an AMD loader
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/seedrandom.js
var require_seedrandom = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/seedrandom.js"(exports, module) {
    (function(global2, pool, math) {
      var width = 256, chunks = 6, digits = 52, rngname = "random", startdenom = math.pow(width, chunks), significance = math.pow(2, digits), overflow = significance * 2, mask = width - 1, nodecrypto;
      function seedrandom(seed, options, callback) {
        var key = [];
        options = options == true ? { entropy: true } : options || {};
        var shortseed = mixkey(flatten(
          options.entropy ? [seed, tostring(pool)] : seed == null ? autoseed() : seed,
          3
        ), key);
        var arc4 = new ARC4(key);
        var prng = function() {
          var n = arc4.g(chunks), d = startdenom, x = 0;
          while (n < significance) {
            n = (n + x) * width;
            d *= width;
            x = arc4.g(1);
          }
          while (n >= overflow) {
            n /= 2;
            d /= 2;
            x >>>= 1;
          }
          return (n + x) / d;
        };
        prng.int32 = function() {
          return arc4.g(4) | 0;
        };
        prng.quick = function() {
          return arc4.g(4) / 4294967296;
        };
        prng.double = prng;
        mixkey(tostring(arc4.S), pool);
        return (options.pass || callback || function(prng2, seed2, is_math_call, state) {
          if (state) {
            if (state.S) {
              copy(state, arc4);
            }
            prng2.state = function() {
              return copy(arc4, {});
            };
          }
          if (is_math_call) {
            math[rngname] = prng2;
            return seed2;
          } else return prng2;
        })(
          prng,
          shortseed,
          "global" in options ? options.global : this == math,
          options.state
        );
      }
      function ARC4(key) {
        var t, keylen = key.length, me = this, i = 0, j = me.i = me.j = 0, s = me.S = [];
        if (!keylen) {
          key = [keylen++];
        }
        while (i < width) {
          s[i] = i++;
        }
        for (i = 0; i < width; i++) {
          s[i] = s[j = mask & j + key[i % keylen] + (t = s[i])];
          s[j] = t;
        }
        (me.g = function(count) {
          var t2, r = 0, i2 = me.i, j2 = me.j, s2 = me.S;
          while (count--) {
            t2 = s2[i2 = mask & i2 + 1];
            r = r * width + s2[mask & (s2[i2] = s2[j2 = mask & j2 + t2]) + (s2[j2] = t2)];
          }
          me.i = i2;
          me.j = j2;
          return r;
        })(width);
      }
      function copy(f, t) {
        t.i = f.i;
        t.j = f.j;
        t.S = f.S.slice();
        return t;
      }
      ;
      function flatten(obj, depth) {
        var result = [], typ = typeof obj, prop;
        if (depth && typ == "object") {
          for (prop in obj) {
            try {
              result.push(flatten(obj[prop], depth - 1));
            } catch (e) {
            }
          }
        }
        return result.length ? result : typ == "string" ? obj : obj + "\0";
      }
      function mixkey(seed, key) {
        var stringseed = seed + "", smear, j = 0;
        while (j < stringseed.length) {
          key[mask & j] = mask & (smear ^= key[mask & j] * 19) + stringseed.charCodeAt(j++);
        }
        return tostring(key);
      }
      function autoseed() {
        try {
          var out;
          if (nodecrypto && (out = nodecrypto.randomBytes)) {
            out = out(width);
          } else {
            out = new Uint8Array(width);
            (global2.crypto || global2.msCrypto).getRandomValues(out);
          }
          return tostring(out);
        } catch (e) {
          var browser = global2.navigator, plugins = browser && browser.plugins;
          return [+/* @__PURE__ */ new Date(), global2, plugins, global2.screen, tostring(pool)];
        }
      }
      function tostring(a) {
        return String.fromCharCode.apply(0, a);
      }
      mixkey(math.random(), pool);
      if (typeof module == "object" && module.exports) {
        module.exports = seedrandom;
        try {
          nodecrypto = __require("crypto");
        } catch (ex) {
        }
      } else if (typeof define == "function" && define.amd) {
        define(function() {
          return seedrandom;
        });
      } else {
        math["seed" + rngname] = seedrandom;
      }
    })(
      // global: `self` in browsers (including strict mode and web workers),
      // otherwise `this` in Node and other environments
      typeof self !== "undefined" ? self : exports,
      [],
      // pool: entropy pool starts empty
      Math
      // math: package containing random, pow, and seedrandom
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/index.js
var require_seedrandom2 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/seedrandom@3.0.5/node_modules/seedrandom/index.js"(exports, module) {
    var alea = require_alea();
    var xor128 = require_xor128();
    var xorwow = require_xorwow();
    var xorshift7 = require_xorshift7();
    var xor4096 = require_xor4096();
    var tychei = require_tychei();
    var sr = require_seedrandom();
    sr.alea = alea;
    sr.xor128 = xor128;
    sr.xorwow = xorwow;
    sr.xorshift7 = xorshift7;
    sr.xor4096 = xor4096;
    sr.tychei = tychei;
    module.exports = sr;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/cuint@0.2.2/node_modules/cuint/lib/uint32.js
var require_uint32 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/cuint@0.2.2/node_modules/cuint/lib/uint32.js"(exports, module) {
    (function(root) {
      var radixPowerCache = {
        36: UINT32(Math.pow(36, 5)),
        16: UINT32(Math.pow(16, 7)),
        10: UINT32(Math.pow(10, 9)),
        2: UINT32(Math.pow(2, 30))
      };
      var radixCache = {
        36: UINT32(36),
        16: UINT32(16),
        10: UINT32(10),
        2: UINT32(2)
      };
      function UINT32(l, h) {
        if (!(this instanceof UINT32))
          return new UINT32(l, h);
        this._low = 0;
        this._high = 0;
        this.remainder = null;
        if (typeof h == "undefined")
          return fromNumber.call(this, l);
        if (typeof l == "string")
          return fromString.call(this, l, h);
        fromBits.call(this, l, h);
      }
      function fromBits(l, h) {
        this._low = l | 0;
        this._high = h | 0;
        return this;
      }
      UINT32.prototype.fromBits = fromBits;
      function fromNumber(value) {
        this._low = value & 65535;
        this._high = value >>> 16;
        return this;
      }
      UINT32.prototype.fromNumber = fromNumber;
      function fromString(s, radix) {
        var value = parseInt(s, radix || 10);
        this._low = value & 65535;
        this._high = value >>> 16;
        return this;
      }
      UINT32.prototype.fromString = fromString;
      UINT32.prototype.toNumber = function() {
        return this._high * 65536 + this._low;
      };
      UINT32.prototype.toString = function(radix) {
        return this.toNumber().toString(radix || 10);
      };
      UINT32.prototype.add = function(other) {
        var a00 = this._low + other._low;
        var a16 = a00 >>> 16;
        a16 += this._high + other._high;
        this._low = a00 & 65535;
        this._high = a16 & 65535;
        return this;
      };
      UINT32.prototype.subtract = function(other) {
        return this.add(other.clone().negate());
      };
      UINT32.prototype.multiply = function(other) {
        var a16 = this._high;
        var a00 = this._low;
        var b16 = other._high;
        var b00 = other._low;
        var c16, c00;
        c00 = a00 * b00;
        c16 = c00 >>> 16;
        c16 += a16 * b00;
        c16 &= 65535;
        c16 += a00 * b16;
        this._low = c00 & 65535;
        this._high = c16 & 65535;
        return this;
      };
      UINT32.prototype.div = function(other) {
        if (other._low == 0 && other._high == 0) throw Error("division by zero");
        if (other._high == 0 && other._low == 1) {
          this.remainder = new UINT32(0);
          return this;
        }
        if (other.gt(this)) {
          this.remainder = this.clone();
          this._low = 0;
          this._high = 0;
          return this;
        }
        if (this.eq(other)) {
          this.remainder = new UINT32(0);
          this._low = 1;
          this._high = 0;
          return this;
        }
        var _other = other.clone();
        var i = -1;
        while (!this.lt(_other)) {
          _other.shiftLeft(1, true);
          i++;
        }
        this.remainder = this.clone();
        this._low = 0;
        this._high = 0;
        for (; i >= 0; i--) {
          _other.shiftRight(1);
          if (!this.remainder.lt(_other)) {
            this.remainder.subtract(_other);
            if (i >= 16) {
              this._high |= 1 << i - 16;
            } else {
              this._low |= 1 << i;
            }
          }
        }
        return this;
      };
      UINT32.prototype.negate = function() {
        var v = (~this._low & 65535) + 1;
        this._low = v & 65535;
        this._high = ~this._high + (v >>> 16) & 65535;
        return this;
      };
      UINT32.prototype.equals = UINT32.prototype.eq = function(other) {
        return this._low == other._low && this._high == other._high;
      };
      UINT32.prototype.greaterThan = UINT32.prototype.gt = function(other) {
        if (this._high > other._high) return true;
        if (this._high < other._high) return false;
        return this._low > other._low;
      };
      UINT32.prototype.lessThan = UINT32.prototype.lt = function(other) {
        if (this._high < other._high) return true;
        if (this._high > other._high) return false;
        return this._low < other._low;
      };
      UINT32.prototype.or = function(other) {
        this._low |= other._low;
        this._high |= other._high;
        return this;
      };
      UINT32.prototype.and = function(other) {
        this._low &= other._low;
        this._high &= other._high;
        return this;
      };
      UINT32.prototype.not = function() {
        this._low = ~this._low & 65535;
        this._high = ~this._high & 65535;
        return this;
      };
      UINT32.prototype.xor = function(other) {
        this._low ^= other._low;
        this._high ^= other._high;
        return this;
      };
      UINT32.prototype.shiftRight = UINT32.prototype.shiftr = function(n) {
        if (n > 16) {
          this._low = this._high >> n - 16;
          this._high = 0;
        } else if (n == 16) {
          this._low = this._high;
          this._high = 0;
        } else {
          this._low = this._low >> n | this._high << 16 - n & 65535;
          this._high >>= n;
        }
        return this;
      };
      UINT32.prototype.shiftLeft = UINT32.prototype.shiftl = function(n, allowOverflow) {
        if (n > 16) {
          this._high = this._low << n - 16;
          this._low = 0;
          if (!allowOverflow) {
            this._high &= 65535;
          }
        } else if (n == 16) {
          this._high = this._low;
          this._low = 0;
        } else {
          this._high = this._high << n | this._low >> 16 - n;
          this._low = this._low << n & 65535;
          if (!allowOverflow) {
            this._high &= 65535;
          }
        }
        return this;
      };
      UINT32.prototype.rotateLeft = UINT32.prototype.rotl = function(n) {
        var v = this._high << 16 | this._low;
        v = v << n | v >>> 32 - n;
        this._low = v & 65535;
        this._high = v >>> 16;
        return this;
      };
      UINT32.prototype.rotateRight = UINT32.prototype.rotr = function(n) {
        var v = this._high << 16 | this._low;
        v = v >>> n | v << 32 - n;
        this._low = v & 65535;
        this._high = v >>> 16;
        return this;
      };
      UINT32.prototype.clone = function() {
        return new UINT32(this._low, this._high);
      };
      if (typeof define != "undefined" && define.amd) {
        define([], function() {
          return UINT32;
        });
      } else if (typeof module != "undefined" && module.exports) {
        module.exports = UINT32;
      } else {
        root["UINT32"] = UINT32;
      }
    })(exports);
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/cuint@0.2.2/node_modules/cuint/lib/uint64.js
var require_uint64 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/cuint@0.2.2/node_modules/cuint/lib/uint64.js"(exports, module) {
    (function(root) {
      var radixPowerCache = {
        16: UINT64(Math.pow(16, 5)),
        10: UINT64(Math.pow(10, 5)),
        2: UINT64(Math.pow(2, 5))
      };
      var radixCache = {
        16: UINT64(16),
        10: UINT64(10),
        2: UINT64(2)
      };
      function UINT64(a00, a16, a32, a48) {
        if (!(this instanceof UINT64))
          return new UINT64(a00, a16, a32, a48);
        this.remainder = null;
        if (typeof a00 == "string")
          return fromString.call(this, a00, a16);
        if (typeof a16 == "undefined")
          return fromNumber.call(this, a00);
        fromBits.apply(this, arguments);
      }
      function fromBits(a00, a16, a32, a48) {
        if (typeof a32 == "undefined") {
          this._a00 = a00 & 65535;
          this._a16 = a00 >>> 16;
          this._a32 = a16 & 65535;
          this._a48 = a16 >>> 16;
          return this;
        }
        this._a00 = a00 | 0;
        this._a16 = a16 | 0;
        this._a32 = a32 | 0;
        this._a48 = a48 | 0;
        return this;
      }
      UINT64.prototype.fromBits = fromBits;
      function fromNumber(value) {
        this._a00 = value & 65535;
        this._a16 = value >>> 16;
        this._a32 = 0;
        this._a48 = 0;
        return this;
      }
      UINT64.prototype.fromNumber = fromNumber;
      function fromString(s, radix) {
        radix = radix || 10;
        this._a00 = 0;
        this._a16 = 0;
        this._a32 = 0;
        this._a48 = 0;
        var radixUint = radixPowerCache[radix] || new UINT64(Math.pow(radix, 5));
        for (var i = 0, len = s.length; i < len; i += 5) {
          var size = Math.min(5, len - i);
          var value = parseInt(s.slice(i, i + size), radix);
          this.multiply(
            size < 5 ? new UINT64(Math.pow(radix, size)) : radixUint
          ).add(new UINT64(value));
        }
        return this;
      }
      UINT64.prototype.fromString = fromString;
      UINT64.prototype.toNumber = function() {
        return this._a16 * 65536 + this._a00;
      };
      UINT64.prototype.toString = function(radix) {
        radix = radix || 10;
        var radixUint = radixCache[radix] || new UINT64(radix);
        if (!this.gt(radixUint)) return this.toNumber().toString(radix);
        var self2 = this.clone();
        var res = new Array(64);
        for (var i = 63; i >= 0; i--) {
          self2.div(radixUint);
          res[i] = self2.remainder.toNumber().toString(radix);
          if (!self2.gt(radixUint)) break;
        }
        res[i - 1] = self2.toNumber().toString(radix);
        return res.join("");
      };
      UINT64.prototype.add = function(other) {
        var a00 = this._a00 + other._a00;
        var a16 = a00 >>> 16;
        a16 += this._a16 + other._a16;
        var a32 = a16 >>> 16;
        a32 += this._a32 + other._a32;
        var a48 = a32 >>> 16;
        a48 += this._a48 + other._a48;
        this._a00 = a00 & 65535;
        this._a16 = a16 & 65535;
        this._a32 = a32 & 65535;
        this._a48 = a48 & 65535;
        return this;
      };
      UINT64.prototype.subtract = function(other) {
        return this.add(other.clone().negate());
      };
      UINT64.prototype.multiply = function(other) {
        var a00 = this._a00;
        var a16 = this._a16;
        var a32 = this._a32;
        var a48 = this._a48;
        var b00 = other._a00;
        var b16 = other._a16;
        var b32 = other._a32;
        var b48 = other._a48;
        var c00 = a00 * b00;
        var c16 = c00 >>> 16;
        c16 += a00 * b16;
        var c32 = c16 >>> 16;
        c16 &= 65535;
        c16 += a16 * b00;
        c32 += c16 >>> 16;
        c32 += a00 * b32;
        var c48 = c32 >>> 16;
        c32 &= 65535;
        c32 += a16 * b16;
        c48 += c32 >>> 16;
        c32 &= 65535;
        c32 += a32 * b00;
        c48 += c32 >>> 16;
        c48 += a00 * b48;
        c48 &= 65535;
        c48 += a16 * b32;
        c48 &= 65535;
        c48 += a32 * b16;
        c48 &= 65535;
        c48 += a48 * b00;
        this._a00 = c00 & 65535;
        this._a16 = c16 & 65535;
        this._a32 = c32 & 65535;
        this._a48 = c48 & 65535;
        return this;
      };
      UINT64.prototype.div = function(other) {
        if (other._a16 == 0 && other._a32 == 0 && other._a48 == 0) {
          if (other._a00 == 0) throw Error("division by zero");
          if (other._a00 == 1) {
            this.remainder = new UINT64(0);
            return this;
          }
        }
        if (other.gt(this)) {
          this.remainder = this.clone();
          this._a00 = 0;
          this._a16 = 0;
          this._a32 = 0;
          this._a48 = 0;
          return this;
        }
        if (this.eq(other)) {
          this.remainder = new UINT64(0);
          this._a00 = 1;
          this._a16 = 0;
          this._a32 = 0;
          this._a48 = 0;
          return this;
        }
        var _other = other.clone();
        var i = -1;
        while (!this.lt(_other)) {
          _other.shiftLeft(1, true);
          i++;
        }
        this.remainder = this.clone();
        this._a00 = 0;
        this._a16 = 0;
        this._a32 = 0;
        this._a48 = 0;
        for (; i >= 0; i--) {
          _other.shiftRight(1);
          if (!this.remainder.lt(_other)) {
            this.remainder.subtract(_other);
            if (i >= 48) {
              this._a48 |= 1 << i - 48;
            } else if (i >= 32) {
              this._a32 |= 1 << i - 32;
            } else if (i >= 16) {
              this._a16 |= 1 << i - 16;
            } else {
              this._a00 |= 1 << i;
            }
          }
        }
        return this;
      };
      UINT64.prototype.negate = function() {
        var v = (~this._a00 & 65535) + 1;
        this._a00 = v & 65535;
        v = (~this._a16 & 65535) + (v >>> 16);
        this._a16 = v & 65535;
        v = (~this._a32 & 65535) + (v >>> 16);
        this._a32 = v & 65535;
        this._a48 = ~this._a48 + (v >>> 16) & 65535;
        return this;
      };
      UINT64.prototype.equals = UINT64.prototype.eq = function(other) {
        return this._a48 == other._a48 && this._a00 == other._a00 && this._a32 == other._a32 && this._a16 == other._a16;
      };
      UINT64.prototype.greaterThan = UINT64.prototype.gt = function(other) {
        if (this._a48 > other._a48) return true;
        if (this._a48 < other._a48) return false;
        if (this._a32 > other._a32) return true;
        if (this._a32 < other._a32) return false;
        if (this._a16 > other._a16) return true;
        if (this._a16 < other._a16) return false;
        return this._a00 > other._a00;
      };
      UINT64.prototype.lessThan = UINT64.prototype.lt = function(other) {
        if (this._a48 < other._a48) return true;
        if (this._a48 > other._a48) return false;
        if (this._a32 < other._a32) return true;
        if (this._a32 > other._a32) return false;
        if (this._a16 < other._a16) return true;
        if (this._a16 > other._a16) return false;
        return this._a00 < other._a00;
      };
      UINT64.prototype.or = function(other) {
        this._a00 |= other._a00;
        this._a16 |= other._a16;
        this._a32 |= other._a32;
        this._a48 |= other._a48;
        return this;
      };
      UINT64.prototype.and = function(other) {
        this._a00 &= other._a00;
        this._a16 &= other._a16;
        this._a32 &= other._a32;
        this._a48 &= other._a48;
        return this;
      };
      UINT64.prototype.xor = function(other) {
        this._a00 ^= other._a00;
        this._a16 ^= other._a16;
        this._a32 ^= other._a32;
        this._a48 ^= other._a48;
        return this;
      };
      UINT64.prototype.not = function() {
        this._a00 = ~this._a00 & 65535;
        this._a16 = ~this._a16 & 65535;
        this._a32 = ~this._a32 & 65535;
        this._a48 = ~this._a48 & 65535;
        return this;
      };
      UINT64.prototype.shiftRight = UINT64.prototype.shiftr = function(n) {
        n %= 64;
        if (n >= 48) {
          this._a00 = this._a48 >> n - 48;
          this._a16 = 0;
          this._a32 = 0;
          this._a48 = 0;
        } else if (n >= 32) {
          n -= 32;
          this._a00 = (this._a32 >> n | this._a48 << 16 - n) & 65535;
          this._a16 = this._a48 >> n & 65535;
          this._a32 = 0;
          this._a48 = 0;
        } else if (n >= 16) {
          n -= 16;
          this._a00 = (this._a16 >> n | this._a32 << 16 - n) & 65535;
          this._a16 = (this._a32 >> n | this._a48 << 16 - n) & 65535;
          this._a32 = this._a48 >> n & 65535;
          this._a48 = 0;
        } else {
          this._a00 = (this._a00 >> n | this._a16 << 16 - n) & 65535;
          this._a16 = (this._a16 >> n | this._a32 << 16 - n) & 65535;
          this._a32 = (this._a32 >> n | this._a48 << 16 - n) & 65535;
          this._a48 = this._a48 >> n & 65535;
        }
        return this;
      };
      UINT64.prototype.shiftLeft = UINT64.prototype.shiftl = function(n, allowOverflow) {
        n %= 64;
        if (n >= 48) {
          this._a48 = this._a00 << n - 48;
          this._a32 = 0;
          this._a16 = 0;
          this._a00 = 0;
        } else if (n >= 32) {
          n -= 32;
          this._a48 = this._a16 << n | this._a00 >> 16 - n;
          this._a32 = this._a00 << n & 65535;
          this._a16 = 0;
          this._a00 = 0;
        } else if (n >= 16) {
          n -= 16;
          this._a48 = this._a32 << n | this._a16 >> 16 - n;
          this._a32 = (this._a16 << n | this._a00 >> 16 - n) & 65535;
          this._a16 = this._a00 << n & 65535;
          this._a00 = 0;
        } else {
          this._a48 = this._a48 << n | this._a32 >> 16 - n;
          this._a32 = (this._a32 << n | this._a16 >> 16 - n) & 65535;
          this._a16 = (this._a16 << n | this._a00 >> 16 - n) & 65535;
          this._a00 = this._a00 << n & 65535;
        }
        if (!allowOverflow) {
          this._a48 &= 65535;
        }
        return this;
      };
      UINT64.prototype.rotateLeft = UINT64.prototype.rotl = function(n) {
        n %= 64;
        if (n == 0) return this;
        if (n >= 32) {
          var v = this._a00;
          this._a00 = this._a32;
          this._a32 = v;
          v = this._a48;
          this._a48 = this._a16;
          this._a16 = v;
          if (n == 32) return this;
          n -= 32;
        }
        var high = this._a48 << 16 | this._a32;
        var low = this._a16 << 16 | this._a00;
        var _high = high << n | low >>> 32 - n;
        var _low = low << n | high >>> 32 - n;
        this._a00 = _low & 65535;
        this._a16 = _low >>> 16;
        this._a32 = _high & 65535;
        this._a48 = _high >>> 16;
        return this;
      };
      UINT64.prototype.rotateRight = UINT64.prototype.rotr = function(n) {
        n %= 64;
        if (n == 0) return this;
        if (n >= 32) {
          var v = this._a00;
          this._a00 = this._a32;
          this._a32 = v;
          v = this._a48;
          this._a48 = this._a16;
          this._a16 = v;
          if (n == 32) return this;
          n -= 32;
        }
        var high = this._a48 << 16 | this._a32;
        var low = this._a16 << 16 | this._a00;
        var _high = high >>> n | low << 32 - n;
        var _low = low >>> n | high << 32 - n;
        this._a00 = _low & 65535;
        this._a16 = _low >>> 16;
        this._a32 = _high & 65535;
        this._a48 = _high >>> 16;
        return this;
      };
      UINT64.prototype.clone = function() {
        return new UINT64(this._a00, this._a16, this._a32, this._a48);
      };
      if (typeof define != "undefined" && define.amd) {
        define([], function() {
          return UINT64;
        });
      } else if (typeof module != "undefined" && module.exports) {
        module.exports = UINT64;
      } else {
        root["UINT64"] = UINT64;
      }
    })(exports);
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/cuint@0.2.2/node_modules/cuint/index.js
var require_cuint = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/cuint@0.2.2/node_modules/cuint/index.js"(exports) {
    exports.UINT32 = require_uint32();
    exports.UINT64 = require_uint64();
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/xxhashjs@0.2.2/node_modules/xxhashjs/lib/xxhash.js
var require_xxhash = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/xxhashjs@0.2.2/node_modules/xxhashjs/lib/xxhash.js"(exports, module) {
    var UINT32 = require_cuint().UINT32;
    UINT32.prototype.xxh_update = function(low, high) {
      var b00 = PRIME32_2._low;
      var b16 = PRIME32_2._high;
      var c16, c00;
      c00 = low * b00;
      c16 = c00 >>> 16;
      c16 += high * b00;
      c16 &= 65535;
      c16 += low * b16;
      var a00 = this._low + (c00 & 65535);
      var a16 = a00 >>> 16;
      a16 += this._high + (c16 & 65535);
      var v = a16 << 16 | a00 & 65535;
      v = v << 13 | v >>> 19;
      a00 = v & 65535;
      a16 = v >>> 16;
      b00 = PRIME32_1._low;
      b16 = PRIME32_1._high;
      c00 = a00 * b00;
      c16 = c00 >>> 16;
      c16 += a16 * b00;
      c16 &= 65535;
      c16 += a00 * b16;
      this._low = c00 & 65535;
      this._high = c16 & 65535;
    };
    var PRIME32_1 = UINT32("2654435761");
    var PRIME32_2 = UINT32("2246822519");
    var PRIME32_3 = UINT32("3266489917");
    var PRIME32_4 = UINT32("668265263");
    var PRIME32_5 = UINT32("374761393");
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i = 0, n = str.length; i < n; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 128) utf8.push(charcode);
        else if (charcode < 2048) {
          utf8.push(
            192 | charcode >> 6,
            128 | charcode & 63
          );
        } else if (charcode < 55296 || charcode >= 57344) {
          utf8.push(
            224 | charcode >> 12,
            128 | charcode >> 6 & 63,
            128 | charcode & 63
          );
        } else {
          i++;
          charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
          utf8.push(
            240 | charcode >> 18,
            128 | charcode >> 12 & 63,
            128 | charcode >> 6 & 63,
            128 | charcode & 63
          );
        }
      }
      return new Uint8Array(utf8);
    }
    function XXH() {
      if (arguments.length == 2)
        return new XXH(arguments[1]).update(arguments[0]).digest();
      if (!(this instanceof XXH))
        return new XXH(arguments[0]);
      init.call(this, arguments[0]);
    }
    function init(seed) {
      this.seed = seed instanceof UINT32 ? seed.clone() : UINT32(seed);
      this.v1 = this.seed.clone().add(PRIME32_1).add(PRIME32_2);
      this.v2 = this.seed.clone().add(PRIME32_2);
      this.v3 = this.seed.clone();
      this.v4 = this.seed.clone().subtract(PRIME32_1);
      this.total_len = 0;
      this.memsize = 0;
      this.memory = null;
      return this;
    }
    XXH.prototype.init = init;
    XXH.prototype.update = function(input) {
      var isString = typeof input == "string";
      var isArrayBuffer;
      if (isString) {
        input = toUTF8Array(input);
        isString = false;
        isArrayBuffer = true;
      }
      if (typeof ArrayBuffer !== "undefined" && input instanceof ArrayBuffer) {
        isArrayBuffer = true;
        input = new Uint8Array(input);
      }
      var p = 0;
      var len = input.length;
      var bEnd = p + len;
      if (len == 0) return this;
      this.total_len += len;
      if (this.memsize == 0) {
        if (isString) {
          this.memory = "";
        } else if (isArrayBuffer) {
          this.memory = new Uint8Array(16);
        } else {
          this.memory = new Buffer(16);
        }
      }
      if (this.memsize + len < 16) {
        if (isString) {
          this.memory += input;
        } else if (isArrayBuffer) {
          this.memory.set(input.subarray(0, len), this.memsize);
        } else {
          input.copy(this.memory, this.memsize, 0, len);
        }
        this.memsize += len;
        return this;
      }
      if (this.memsize > 0) {
        if (isString) {
          this.memory += input.slice(0, 16 - this.memsize);
        } else if (isArrayBuffer) {
          this.memory.set(input.subarray(0, 16 - this.memsize), this.memsize);
        } else {
          input.copy(this.memory, this.memsize, 0, 16 - this.memsize);
        }
        var p32 = 0;
        if (isString) {
          this.v1.xxh_update(
            this.memory.charCodeAt(p32 + 1) << 8 | this.memory.charCodeAt(p32),
            this.memory.charCodeAt(p32 + 3) << 8 | this.memory.charCodeAt(p32 + 2)
          );
          p32 += 4;
          this.v2.xxh_update(
            this.memory.charCodeAt(p32 + 1) << 8 | this.memory.charCodeAt(p32),
            this.memory.charCodeAt(p32 + 3) << 8 | this.memory.charCodeAt(p32 + 2)
          );
          p32 += 4;
          this.v3.xxh_update(
            this.memory.charCodeAt(p32 + 1) << 8 | this.memory.charCodeAt(p32),
            this.memory.charCodeAt(p32 + 3) << 8 | this.memory.charCodeAt(p32 + 2)
          );
          p32 += 4;
          this.v4.xxh_update(
            this.memory.charCodeAt(p32 + 1) << 8 | this.memory.charCodeAt(p32),
            this.memory.charCodeAt(p32 + 3) << 8 | this.memory.charCodeAt(p32 + 2)
          );
        } else {
          this.v1.xxh_update(
            this.memory[p32 + 1] << 8 | this.memory[p32],
            this.memory[p32 + 3] << 8 | this.memory[p32 + 2]
          );
          p32 += 4;
          this.v2.xxh_update(
            this.memory[p32 + 1] << 8 | this.memory[p32],
            this.memory[p32 + 3] << 8 | this.memory[p32 + 2]
          );
          p32 += 4;
          this.v3.xxh_update(
            this.memory[p32 + 1] << 8 | this.memory[p32],
            this.memory[p32 + 3] << 8 | this.memory[p32 + 2]
          );
          p32 += 4;
          this.v4.xxh_update(
            this.memory[p32 + 1] << 8 | this.memory[p32],
            this.memory[p32 + 3] << 8 | this.memory[p32 + 2]
          );
        }
        p += 16 - this.memsize;
        this.memsize = 0;
        if (isString) this.memory = "";
      }
      if (p <= bEnd - 16) {
        var limit = bEnd - 16;
        do {
          if (isString) {
            this.v1.xxh_update(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2)
            );
            p += 4;
            this.v2.xxh_update(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2)
            );
            p += 4;
            this.v3.xxh_update(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2)
            );
            p += 4;
            this.v4.xxh_update(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2)
            );
          } else {
            this.v1.xxh_update(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2]
            );
            p += 4;
            this.v2.xxh_update(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2]
            );
            p += 4;
            this.v3.xxh_update(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2]
            );
            p += 4;
            this.v4.xxh_update(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2]
            );
          }
          p += 4;
        } while (p <= limit);
      }
      if (p < bEnd) {
        if (isString) {
          this.memory += input.slice(p);
        } else if (isArrayBuffer) {
          this.memory.set(input.subarray(p, bEnd), this.memsize);
        } else {
          input.copy(this.memory, this.memsize, p, bEnd);
        }
        this.memsize = bEnd - p;
      }
      return this;
    };
    XXH.prototype.digest = function() {
      var input = this.memory;
      var isString = typeof input == "string";
      var p = 0;
      var bEnd = this.memsize;
      var h32, h;
      var u = new UINT32();
      if (this.total_len >= 16) {
        h32 = this.v1.rotl(1).add(this.v2.rotl(7).add(this.v3.rotl(12).add(this.v4.rotl(18))));
      } else {
        h32 = this.seed.clone().add(PRIME32_5);
      }
      h32.add(u.fromNumber(this.total_len));
      while (p <= bEnd - 4) {
        if (isString) {
          u.fromBits(
            input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
            input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2)
          );
        } else {
          u.fromBits(
            input[p + 1] << 8 | input[p],
            input[p + 3] << 8 | input[p + 2]
          );
        }
        h32.add(u.multiply(PRIME32_3)).rotl(17).multiply(PRIME32_4);
        p += 4;
      }
      while (p < bEnd) {
        u.fromBits(isString ? input.charCodeAt(p++) : input[p++], 0);
        h32.add(u.multiply(PRIME32_5)).rotl(11).multiply(PRIME32_1);
      }
      h = h32.clone().shiftRight(15);
      h32.xor(h).multiply(PRIME32_2);
      h = h32.clone().shiftRight(13);
      h32.xor(h).multiply(PRIME32_3);
      h = h32.clone().shiftRight(16);
      h32.xor(h);
      this.init(this.seed);
      return h32;
    };
    module.exports = XXH;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/xxhashjs@0.2.2/node_modules/xxhashjs/lib/xxhash64.js
var require_xxhash64 = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/xxhashjs@0.2.2/node_modules/xxhashjs/lib/xxhash64.js"(exports, module) {
    var UINT64 = require_cuint().UINT64;
    var PRIME64_1 = UINT64("11400714785074694791");
    var PRIME64_2 = UINT64("14029467366897019727");
    var PRIME64_3 = UINT64("1609587929392839161");
    var PRIME64_4 = UINT64("9650029242287828579");
    var PRIME64_5 = UINT64("2870177450012600261");
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i = 0, n = str.length; i < n; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 128) utf8.push(charcode);
        else if (charcode < 2048) {
          utf8.push(
            192 | charcode >> 6,
            128 | charcode & 63
          );
        } else if (charcode < 55296 || charcode >= 57344) {
          utf8.push(
            224 | charcode >> 12,
            128 | charcode >> 6 & 63,
            128 | charcode & 63
          );
        } else {
          i++;
          charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
          utf8.push(
            240 | charcode >> 18,
            128 | charcode >> 12 & 63,
            128 | charcode >> 6 & 63,
            128 | charcode & 63
          );
        }
      }
      return new Uint8Array(utf8);
    }
    function XXH64() {
      if (arguments.length == 2)
        return new XXH64(arguments[1]).update(arguments[0]).digest();
      if (!(this instanceof XXH64))
        return new XXH64(arguments[0]);
      init.call(this, arguments[0]);
    }
    function init(seed) {
      this.seed = seed instanceof UINT64 ? seed.clone() : UINT64(seed);
      this.v1 = this.seed.clone().add(PRIME64_1).add(PRIME64_2);
      this.v2 = this.seed.clone().add(PRIME64_2);
      this.v3 = this.seed.clone();
      this.v4 = this.seed.clone().subtract(PRIME64_1);
      this.total_len = 0;
      this.memsize = 0;
      this.memory = null;
      return this;
    }
    XXH64.prototype.init = init;
    XXH64.prototype.update = function(input) {
      var isString = typeof input == "string";
      var isArrayBuffer;
      if (isString) {
        input = toUTF8Array(input);
        isString = false;
        isArrayBuffer = true;
      }
      if (typeof ArrayBuffer !== "undefined" && input instanceof ArrayBuffer) {
        isArrayBuffer = true;
        input = new Uint8Array(input);
      }
      var p = 0;
      var len = input.length;
      var bEnd = p + len;
      if (len == 0) return this;
      this.total_len += len;
      if (this.memsize == 0) {
        if (isString) {
          this.memory = "";
        } else if (isArrayBuffer) {
          this.memory = new Uint8Array(32);
        } else {
          this.memory = new Buffer(32);
        }
      }
      if (this.memsize + len < 32) {
        if (isString) {
          this.memory += input;
        } else if (isArrayBuffer) {
          this.memory.set(input.subarray(0, len), this.memsize);
        } else {
          input.copy(this.memory, this.memsize, 0, len);
        }
        this.memsize += len;
        return this;
      }
      if (this.memsize > 0) {
        if (isString) {
          this.memory += input.slice(0, 32 - this.memsize);
        } else if (isArrayBuffer) {
          this.memory.set(input.subarray(0, 32 - this.memsize), this.memsize);
        } else {
          input.copy(this.memory, this.memsize, 0, 32 - this.memsize);
        }
        var p64 = 0;
        if (isString) {
          var other;
          other = UINT64(
            this.memory.charCodeAt(p64 + 1) << 8 | this.memory.charCodeAt(p64),
            this.memory.charCodeAt(p64 + 3) << 8 | this.memory.charCodeAt(p64 + 2),
            this.memory.charCodeAt(p64 + 5) << 8 | this.memory.charCodeAt(p64 + 4),
            this.memory.charCodeAt(p64 + 7) << 8 | this.memory.charCodeAt(p64 + 6)
          );
          this.v1.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          p64 += 8;
          other = UINT64(
            this.memory.charCodeAt(p64 + 1) << 8 | this.memory.charCodeAt(p64),
            this.memory.charCodeAt(p64 + 3) << 8 | this.memory.charCodeAt(p64 + 2),
            this.memory.charCodeAt(p64 + 5) << 8 | this.memory.charCodeAt(p64 + 4),
            this.memory.charCodeAt(p64 + 7) << 8 | this.memory.charCodeAt(p64 + 6)
          );
          this.v2.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          p64 += 8;
          other = UINT64(
            this.memory.charCodeAt(p64 + 1) << 8 | this.memory.charCodeAt(p64),
            this.memory.charCodeAt(p64 + 3) << 8 | this.memory.charCodeAt(p64 + 2),
            this.memory.charCodeAt(p64 + 5) << 8 | this.memory.charCodeAt(p64 + 4),
            this.memory.charCodeAt(p64 + 7) << 8 | this.memory.charCodeAt(p64 + 6)
          );
          this.v3.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          p64 += 8;
          other = UINT64(
            this.memory.charCodeAt(p64 + 1) << 8 | this.memory.charCodeAt(p64),
            this.memory.charCodeAt(p64 + 3) << 8 | this.memory.charCodeAt(p64 + 2),
            this.memory.charCodeAt(p64 + 5) << 8 | this.memory.charCodeAt(p64 + 4),
            this.memory.charCodeAt(p64 + 7) << 8 | this.memory.charCodeAt(p64 + 6)
          );
          this.v4.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
        } else {
          var other;
          other = UINT64(
            this.memory[p64 + 1] << 8 | this.memory[p64],
            this.memory[p64 + 3] << 8 | this.memory[p64 + 2],
            this.memory[p64 + 5] << 8 | this.memory[p64 + 4],
            this.memory[p64 + 7] << 8 | this.memory[p64 + 6]
          );
          this.v1.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          p64 += 8;
          other = UINT64(
            this.memory[p64 + 1] << 8 | this.memory[p64],
            this.memory[p64 + 3] << 8 | this.memory[p64 + 2],
            this.memory[p64 + 5] << 8 | this.memory[p64 + 4],
            this.memory[p64 + 7] << 8 | this.memory[p64 + 6]
          );
          this.v2.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          p64 += 8;
          other = UINT64(
            this.memory[p64 + 1] << 8 | this.memory[p64],
            this.memory[p64 + 3] << 8 | this.memory[p64 + 2],
            this.memory[p64 + 5] << 8 | this.memory[p64 + 4],
            this.memory[p64 + 7] << 8 | this.memory[p64 + 6]
          );
          this.v3.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          p64 += 8;
          other = UINT64(
            this.memory[p64 + 1] << 8 | this.memory[p64],
            this.memory[p64 + 3] << 8 | this.memory[p64 + 2],
            this.memory[p64 + 5] << 8 | this.memory[p64 + 4],
            this.memory[p64 + 7] << 8 | this.memory[p64 + 6]
          );
          this.v4.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
        }
        p += 32 - this.memsize;
        this.memsize = 0;
        if (isString) this.memory = "";
      }
      if (p <= bEnd - 32) {
        var limit = bEnd - 32;
        do {
          if (isString) {
            var other;
            other = UINT64(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2),
              input.charCodeAt(p + 5) << 8 | input.charCodeAt(p + 4),
              input.charCodeAt(p + 7) << 8 | input.charCodeAt(p + 6)
            );
            this.v1.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
            p += 8;
            other = UINT64(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2),
              input.charCodeAt(p + 5) << 8 | input.charCodeAt(p + 4),
              input.charCodeAt(p + 7) << 8 | input.charCodeAt(p + 6)
            );
            this.v2.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
            p += 8;
            other = UINT64(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2),
              input.charCodeAt(p + 5) << 8 | input.charCodeAt(p + 4),
              input.charCodeAt(p + 7) << 8 | input.charCodeAt(p + 6)
            );
            this.v3.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
            p += 8;
            other = UINT64(
              input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
              input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2),
              input.charCodeAt(p + 5) << 8 | input.charCodeAt(p + 4),
              input.charCodeAt(p + 7) << 8 | input.charCodeAt(p + 6)
            );
            this.v4.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          } else {
            var other;
            other = UINT64(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2],
              input[p + 5] << 8 | input[p + 4],
              input[p + 7] << 8 | input[p + 6]
            );
            this.v1.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
            p += 8;
            other = UINT64(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2],
              input[p + 5] << 8 | input[p + 4],
              input[p + 7] << 8 | input[p + 6]
            );
            this.v2.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
            p += 8;
            other = UINT64(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2],
              input[p + 5] << 8 | input[p + 4],
              input[p + 7] << 8 | input[p + 6]
            );
            this.v3.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
            p += 8;
            other = UINT64(
              input[p + 1] << 8 | input[p],
              input[p + 3] << 8 | input[p + 2],
              input[p + 5] << 8 | input[p + 4],
              input[p + 7] << 8 | input[p + 6]
            );
            this.v4.add(other.multiply(PRIME64_2)).rotl(31).multiply(PRIME64_1);
          }
          p += 8;
        } while (p <= limit);
      }
      if (p < bEnd) {
        if (isString) {
          this.memory += input.slice(p);
        } else if (isArrayBuffer) {
          this.memory.set(input.subarray(p, bEnd), this.memsize);
        } else {
          input.copy(this.memory, this.memsize, p, bEnd);
        }
        this.memsize = bEnd - p;
      }
      return this;
    };
    XXH64.prototype.digest = function() {
      var input = this.memory;
      var isString = typeof input == "string";
      var p = 0;
      var bEnd = this.memsize;
      var h64, h;
      var u = new UINT64();
      if (this.total_len >= 32) {
        h64 = this.v1.clone().rotl(1);
        h64.add(this.v2.clone().rotl(7));
        h64.add(this.v3.clone().rotl(12));
        h64.add(this.v4.clone().rotl(18));
        h64.xor(this.v1.multiply(PRIME64_2).rotl(31).multiply(PRIME64_1));
        h64.multiply(PRIME64_1).add(PRIME64_4);
        h64.xor(this.v2.multiply(PRIME64_2).rotl(31).multiply(PRIME64_1));
        h64.multiply(PRIME64_1).add(PRIME64_4);
        h64.xor(this.v3.multiply(PRIME64_2).rotl(31).multiply(PRIME64_1));
        h64.multiply(PRIME64_1).add(PRIME64_4);
        h64.xor(this.v4.multiply(PRIME64_2).rotl(31).multiply(PRIME64_1));
        h64.multiply(PRIME64_1).add(PRIME64_4);
      } else {
        h64 = this.seed.clone().add(PRIME64_5);
      }
      h64.add(u.fromNumber(this.total_len));
      while (p <= bEnd - 8) {
        if (isString) {
          u.fromBits(
            input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
            input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2),
            input.charCodeAt(p + 5) << 8 | input.charCodeAt(p + 4),
            input.charCodeAt(p + 7) << 8 | input.charCodeAt(p + 6)
          );
        } else {
          u.fromBits(
            input[p + 1] << 8 | input[p],
            input[p + 3] << 8 | input[p + 2],
            input[p + 5] << 8 | input[p + 4],
            input[p + 7] << 8 | input[p + 6]
          );
        }
        u.multiply(PRIME64_2).rotl(31).multiply(PRIME64_1);
        h64.xor(u).rotl(27).multiply(PRIME64_1).add(PRIME64_4);
        p += 8;
      }
      if (p + 4 <= bEnd) {
        if (isString) {
          u.fromBits(
            input.charCodeAt(p + 1) << 8 | input.charCodeAt(p),
            input.charCodeAt(p + 3) << 8 | input.charCodeAt(p + 2),
            0,
            0
          );
        } else {
          u.fromBits(
            input[p + 1] << 8 | input[p],
            input[p + 3] << 8 | input[p + 2],
            0,
            0
          );
        }
        h64.xor(u.multiply(PRIME64_1)).rotl(23).multiply(PRIME64_2).add(PRIME64_3);
        p += 4;
      }
      while (p < bEnd) {
        u.fromBits(isString ? input.charCodeAt(p++) : input[p++], 0, 0, 0);
        h64.xor(u.multiply(PRIME64_5)).rotl(11).multiply(PRIME64_1);
      }
      h = h64.clone().shiftRight(33);
      h64.xor(h).multiply(PRIME64_2);
      h = h64.clone().shiftRight(29);
      h64.xor(h).multiply(PRIME64_3);
      h = h64.clone().shiftRight(32);
      h64.xor(h);
      this.init(this.seed);
      return h64;
    };
    module.exports = XXH64;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/xxhashjs@0.2.2/node_modules/xxhashjs/lib/index.js
var require_lib = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/xxhashjs@0.2.2/node_modules/xxhashjs/lib/index.js"(exports, module) {
    module.exports = {
      h32: require_xxhash(),
      h64: require_xxhash64()
    };
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/utils.js
var require_utils = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/utils.js"(exports) {
    "use strict";
    var __values = exports && exports.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getDefaultSeed = exports.isEmptyBuffer = exports.xorBuffer = exports.randomInt = exports.numberToHex = exports.allocateArray = exports.BufferError = void 0;
    exports.BufferError = "The buffer class must be available, if you are a browser user use the buffer package (https://www.npmjs.com/package/buffer)";
    function allocateArray(size, defaultValue) {
      var array = new Array(size);
      var getDefault = typeof defaultValue === "function" ? defaultValue : function() {
        return defaultValue;
      };
      for (var ind = 0; ind < size; ind++) {
        array[ind] = getDefault();
      }
      return array;
    }
    exports.allocateArray = allocateArray;
    function numberToHex(elem) {
      var e = Number(elem).toString(16);
      if (e.length % 4 !== 0) {
        e = "0".repeat(4 - e.length % 4) + e;
      }
      return e;
    }
    exports.numberToHex = numberToHex;
    function randomInt(min, max, random) {
      if (random === void 0) {
        random = Math.random;
      }
      min = Math.ceil(min);
      max = Math.floor(max);
      var rn = random();
      return Math.floor(rn * (max - min + 1)) + min;
    }
    exports.randomInt = randomInt;
    function xorBuffer(a, b) {
      var length = Math.max(a.length, b.length);
      var buffer = Buffer.allocUnsafe(length).fill(0);
      for (var i = 0; i < length; ++i) {
        if (i < a.length && i < b.length) {
          buffer[length - i - 1] = a[a.length - i - 1] ^ b[b.length - i - 1];
        } else if (i < a.length && i >= b.length) {
          buffer[length - i - 1] ^= a[a.length - i - 1];
        } else if (i < b.length && i >= a.length) {
          buffer[length - i - 1] ^= b[b.length - i - 1];
        }
      }
      var start = 0;
      var it = buffer.values();
      var value = it.next();
      while (!value.done && value.value === 0) {
        start++;
        value = it.next();
      }
      return buffer.slice(start);
    }
    exports.xorBuffer = xorBuffer;
    function isEmptyBuffer(buffer) {
      var e_1, _a;
      if (buffer === null || !buffer)
        return true;
      try {
        for (var buffer_1 = __values(buffer), buffer_1_1 = buffer_1.next(); !buffer_1_1.done; buffer_1_1 = buffer_1.next()) {
          var value = buffer_1_1.value;
          if (value !== 0) {
            return false;
          }
        }
      } catch (e_1_1) {
        e_1 = { error: e_1_1 };
      } finally {
        try {
          if (buffer_1_1 && !buffer_1_1.done && (_a = buffer_1.return)) _a.call(buffer_1);
        } finally {
          if (e_1) throw e_1.error;
        }
      }
      return true;
    }
    exports.isEmptyBuffer = isEmptyBuffer;
    function getDefaultSeed() {
      return 78187493520;
    }
    exports.getDefaultSeed = getDefaultSeed;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/hashing/hashing.js
var require_hashing = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/hashing/hashing.js"(exports) {
    "use strict";
    var __read = exports && exports.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports && exports.__spreadArray || function(to, from, pack) {
      if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
          if (!ar) ar = Array.prototype.slice.call(from, 0, i);
          ar[i] = from[i];
        }
      }
      return to.concat(ar || Array.prototype.slice.call(from));
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var xxhashjs_1 = __importDefault(require_lib());
    var utils_1 = require_utils();
    var Hashing = (
      /** @class */
      (function() {
        function Hashing2() {
        }
        Hashing2.prototype.doubleHashing = function(n, hashA, hashB, size) {
          return Math.abs((hashA + n * hashB + Math.floor((Math.pow(n, 3) - n) / 6)) % size);
        };
        Hashing2.prototype.getDistinctIndexes = function(element, size, number, seed) {
          if (seed === void 0) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          var n = 0;
          var indexes = /* @__PURE__ */ new Set();
          var hashes = this.hashTwice(element, seed);
          while (indexes.size < number) {
            var ind = hashes.first % size;
            if (!indexes.has(ind)) {
              indexes.add(ind);
            }
            hashes.first = (hashes.first + hashes.second) % size;
            hashes.second = (hashes.second + n) % size;
            n++;
            if (n > size) {
              seed++;
              hashes = this.hashTwice(element, seed);
            }
          }
          return __spreadArray([], __read(indexes.values()), false);
        };
        Hashing2.prototype.getIndexes = function(element, size, hashCount, seed) {
          if (seed === void 0) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          var arr = [];
          var hashes = this.hashTwice(element, seed);
          for (var i = 0; i < hashCount; i++) {
            arr.push(this.doubleHashing(i, hashes.first, hashes.second, size));
          }
          return arr;
        };
        Hashing2.prototype.serialize = function(element, seed) {
          if (!seed) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          return Number(xxhashjs_1.default.h64(element, seed).toNumber());
        };
        Hashing2.prototype.hashTwice = function(value, seed) {
          if (seed === void 0) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          return {
            first: this.serialize(value, seed + 1),
            second: this.serialize(value, seed + 2)
          };
        };
        Hashing2.prototype.hashTwiceAsString = function(value, seed) {
          var _a = this.hashTwice(value, seed), first = _a.first, second = _a.second;
          return {
            first: (0, utils_1.numberToHex)(first),
            second: (0, utils_1.numberToHex)(second)
          };
        };
        Hashing2.prototype.hashTwiceIntAndString = function(val, seed) {
          if (seed === void 0) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          var one = this.hashIntAndString(val, seed + 1);
          var two = this.hashIntAndString(val, seed + 2);
          return {
            int: {
              first: one.int,
              second: two.int
            },
            string: {
              first: one.string,
              second: two.string
            }
          };
        };
        Hashing2.prototype.hashAsInt = function(elem, seed) {
          if (seed === void 0) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          return this.serialize(elem, seed);
        };
        Hashing2.prototype.hashIntAndString = function(elem, seed) {
          var hash = this.hashAsInt(elem, seed);
          return { int: hash, string: (0, utils_1.numberToHex)(hash) };
        };
        return Hashing2;
      })()
    );
    exports.default = Hashing;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/base-filter.js
var require_base_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/base-filter.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var seedrandom_1 = __importDefault(require_seedrandom2());
    var hashing_1 = __importDefault(require_hashing());
    var utils_1 = require_utils();
    var BaseFilter = (
      /** @class */
      (function() {
        function BaseFilter2() {
          this._seed = (0, utils_1.getDefaultSeed)();
          this._rng = (0, seedrandom_1.default)("".concat(this._seed));
          this._hashing = new hashing_1.default();
        }
        Object.defineProperty(BaseFilter2.prototype, "seed", {
          /**
           * Get the seed used in this structure
           */
          get: function() {
            return this._seed;
          },
          /**
           * Set the seed for this structure
           * @param  seed the new seed that will be used in this structure
           */
          set: function(seed) {
            this._seed = seed;
            this._rng = (0, seedrandom_1.default)("".concat(this._seed));
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(BaseFilter2.prototype, "random", {
          /**
           * Get a function used to draw random number
           * @return A factory function used to draw random integer
           */
          get: function() {
            return this._rng;
          },
          enumerable: false,
          configurable: true
        });
        BaseFilter2.prototype.nextInt32 = function() {
          return this._rng.int32();
        };
        BaseFilter2.prototype.saveAsJSON = function() {
          throw new Error("not-implemented");
        };
        BaseFilter2.fromJSON = function(json) {
          throw new Error("not-implemented");
        };
        return BaseFilter2;
      })()
    );
    exports.default = BaseFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/base64-arraybuffer@1.0.2/node_modules/base64-arraybuffer/dist/base64-arraybuffer.umd.js
var require_base64_arraybuffer_umd = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/base64-arraybuffer@1.0.2/node_modules/base64-arraybuffer/dist/base64-arraybuffer.umd.js"(exports, module) {
    (function(global2, factory) {
      typeof exports === "object" && typeof module !== "undefined" ? factory(exports) : typeof define === "function" && define.amd ? define(["exports"], factory) : (global2 = typeof globalThis !== "undefined" ? globalThis : global2 || self, factory(global2["base64-arraybuffer"] = {}));
    })(exports, (function(exports2) {
      "use strict";
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      var lookup = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
      for (var i = 0; i < chars.length; i++) {
        lookup[chars.charCodeAt(i)] = i;
      }
      var encode = function(arraybuffer) {
        var bytes = new Uint8Array(arraybuffer), i2, len = bytes.length, base64 = "";
        for (i2 = 0; i2 < len; i2 += 3) {
          base64 += chars[bytes[i2] >> 2];
          base64 += chars[(bytes[i2] & 3) << 4 | bytes[i2 + 1] >> 4];
          base64 += chars[(bytes[i2 + 1] & 15) << 2 | bytes[i2 + 2] >> 6];
          base64 += chars[bytes[i2 + 2] & 63];
        }
        if (len % 3 === 2) {
          base64 = base64.substring(0, base64.length - 1) + "=";
        } else if (len % 3 === 1) {
          base64 = base64.substring(0, base64.length - 2) + "==";
        }
        return base64;
      };
      var decode = function(base64) {
        var bufferLength = base64.length * 0.75, len = base64.length, i2, p = 0, encoded1, encoded2, encoded3, encoded4;
        if (base64[base64.length - 1] === "=") {
          bufferLength--;
          if (base64[base64.length - 2] === "=") {
            bufferLength--;
          }
        }
        var arraybuffer = new ArrayBuffer(bufferLength), bytes = new Uint8Array(arraybuffer);
        for (i2 = 0; i2 < len; i2 += 4) {
          encoded1 = lookup[base64.charCodeAt(i2)];
          encoded2 = lookup[base64.charCodeAt(i2 + 1)];
          encoded3 = lookup[base64.charCodeAt(i2 + 2)];
          encoded4 = lookup[base64.charCodeAt(i2 + 3)];
          bytes[p++] = encoded1 << 2 | encoded2 >> 4;
          bytes[p++] = (encoded2 & 15) << 4 | encoded3 >> 2;
          bytes[p++] = (encoded3 & 3) << 6 | encoded4 & 63;
        }
        return arraybuffer;
      };
      exports2.decode = decode;
      exports2.encode = encode;
      Object.defineProperty(exports2, "__esModule", { value: true });
    }));
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/bit-set.js
var require_bit_set = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/bit-set.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var base64_arraybuffer_1 = require_base64_arraybuffer_umd();
    var bitsPerWord = 8;
    var BitSet = (
      /** @class */
      (function() {
        function BitSet2(size) {
          var diff = bitsPerWord - size % bitsPerWord;
          this.size = size + ([0, 8].includes(diff) ? 0 : diff);
          this.array = new Uint8Array(Math.ceil(this.size / bitsPerWord));
        }
        BitSet2.prototype.has = function(index) {
          var wordIndex = Math.floor(index / bitsPerWord);
          var mask = 1 << index % bitsPerWord;
          return (this.array[wordIndex] & mask) !== 0;
        };
        BitSet2.prototype.add = function(index) {
          var wordIndex = Math.floor(index / bitsPerWord);
          var mask = 1 << index % bitsPerWord;
          this.array[wordIndex] = this.array[wordIndex] | mask;
        };
        BitSet2.prototype.max = function() {
          for (var i = this.array.length - 1; i >= 0; i--) {
            var bits = this.array[i];
            if (bits) {
              return BitSet2.highBit(bits) + i * bitsPerWord;
            }
          }
          return 0;
        };
        BitSet2.prototype.bitCount = function() {
          var result = 0;
          for (var i = 0; i < this.array.length; i++) {
            result += BitSet2.countBits(this.array[i]);
          }
          return result;
        };
        BitSet2.prototype.equals = function(other) {
          if (other.size !== this.size) {
            return false;
          }
          for (var i = 0; i < this.array.length; i++) {
            if (this.array[i] !== other.array[i]) {
              return false;
            }
          }
          return true;
        };
        BitSet2.prototype.export = function() {
          return {
            size: this.size,
            content: (0, base64_arraybuffer_1.encode)(this.array)
          };
        };
        BitSet2.import = function(data) {
          if (typeof data.size !== "number") {
            throw Error("BitSet missing size");
          }
          if (typeof data.content !== "string") {
            throw Error("BitSet: missing content");
          }
          var result = new BitSet2(data.size);
          var buffer = (0, base64_arraybuffer_1.decode)(data.content);
          result.array = new Uint8Array(buffer);
          return result;
        };
        BitSet2.highBit = function(bits) {
          var result = bitsPerWord - 1;
          var mask = 1 << result;
          while (result >= 0 && (mask & bits) !== mask) {
            mask >>>= 1;
            result--;
          }
          return result;
        };
        BitSet2.countBits = function(bits) {
          var result = bits & 1;
          while (bits !== 0) {
            bits = bits >>> 1;
            result += bits & 1;
          }
          return result;
        };
        return BitSet2;
      })()
    );
    exports.default = BitSet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/reflect-metadata@0.1.14/node_modules/reflect-metadata/Reflect.js
var require_Reflect = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/reflect-metadata@0.1.14/node_modules/reflect-metadata/Reflect.js"() {
    var Reflect2;
    (function(Reflect3) {
      (function(factory) {
        var root = typeof global === "object" ? global : typeof self === "object" ? self : typeof this === "object" ? this : Function("return this;")();
        var exporter = makeExporter(Reflect3);
        if (typeof root.Reflect === "undefined") {
          root.Reflect = Reflect3;
        } else {
          exporter = makeExporter(root.Reflect, exporter);
        }
        factory(exporter);
        function makeExporter(target, previous) {
          return function(key, value) {
            if (typeof target[key] !== "function") {
              Object.defineProperty(target, key, { configurable: true, writable: true, value });
            }
            if (previous)
              previous(key, value);
          };
        }
      })(function(exporter) {
        var hasOwn = Object.prototype.hasOwnProperty;
        var supportsSymbol = typeof Symbol === "function";
        var toPrimitiveSymbol = supportsSymbol && typeof Symbol.toPrimitive !== "undefined" ? Symbol.toPrimitive : "@@toPrimitive";
        var iteratorSymbol = supportsSymbol && typeof Symbol.iterator !== "undefined" ? Symbol.iterator : "@@iterator";
        var supportsCreate = typeof Object.create === "function";
        var supportsProto = { __proto__: [] } instanceof Array;
        var downLevel = !supportsCreate && !supportsProto;
        var HashMap = {
          // create an object in dictionary mode (a.k.a. "slow" mode in v8)
          create: supportsCreate ? function() {
            return MakeDictionary(/* @__PURE__ */ Object.create(null));
          } : supportsProto ? function() {
            return MakeDictionary({ __proto__: null });
          } : function() {
            return MakeDictionary({});
          },
          has: downLevel ? function(map, key) {
            return hasOwn.call(map, key);
          } : function(map, key) {
            return key in map;
          },
          get: downLevel ? function(map, key) {
            return hasOwn.call(map, key) ? map[key] : void 0;
          } : function(map, key) {
            return map[key];
          }
        };
        var functionPrototype = Object.getPrototypeOf(Function);
        var usePolyfill = typeof process === "object" && process["env"] && process["env"]["REFLECT_METADATA_USE_MAP_POLYFILL"] === "true";
        var _Map = !usePolyfill && typeof Map === "function" && typeof Map.prototype.entries === "function" ? Map : CreateMapPolyfill();
        var _Set = !usePolyfill && typeof Set === "function" && typeof Set.prototype.entries === "function" ? Set : CreateSetPolyfill();
        var _WeakMap = !usePolyfill && typeof WeakMap === "function" ? WeakMap : CreateWeakMapPolyfill();
        var Metadata = new _WeakMap();
        function decorate(decorators, target, propertyKey, attributes) {
          if (!IsUndefined(propertyKey)) {
            if (!IsArray(decorators))
              throw new TypeError();
            if (!IsObject(target))
              throw new TypeError();
            if (!IsObject(attributes) && !IsUndefined(attributes) && !IsNull(attributes))
              throw new TypeError();
            if (IsNull(attributes))
              attributes = void 0;
            propertyKey = ToPropertyKey(propertyKey);
            return DecorateProperty(decorators, target, propertyKey, attributes);
          } else {
            if (!IsArray(decorators))
              throw new TypeError();
            if (!IsConstructor(target))
              throw new TypeError();
            return DecorateConstructor(decorators, target);
          }
        }
        exporter("decorate", decorate);
        function metadata(metadataKey, metadataValue) {
          function decorator(target, propertyKey) {
            if (!IsObject(target))
              throw new TypeError();
            if (!IsUndefined(propertyKey) && !IsPropertyKey(propertyKey))
              throw new TypeError();
            OrdinaryDefineOwnMetadata(metadataKey, metadataValue, target, propertyKey);
          }
          return decorator;
        }
        exporter("metadata", metadata);
        function defineMetadata(metadataKey, metadataValue, target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryDefineOwnMetadata(metadataKey, metadataValue, target, propertyKey);
        }
        exporter("defineMetadata", defineMetadata);
        function hasMetadata(metadataKey, target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryHasMetadata(metadataKey, target, propertyKey);
        }
        exporter("hasMetadata", hasMetadata);
        function hasOwnMetadata(metadataKey, target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryHasOwnMetadata(metadataKey, target, propertyKey);
        }
        exporter("hasOwnMetadata", hasOwnMetadata);
        function getMetadata(metadataKey, target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryGetMetadata(metadataKey, target, propertyKey);
        }
        exporter("getMetadata", getMetadata);
        function getOwnMetadata(metadataKey, target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryGetOwnMetadata(metadataKey, target, propertyKey);
        }
        exporter("getOwnMetadata", getOwnMetadata);
        function getMetadataKeys(target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryMetadataKeys(target, propertyKey);
        }
        exporter("getMetadataKeys", getMetadataKeys);
        function getOwnMetadataKeys(target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          return OrdinaryOwnMetadataKeys(target, propertyKey);
        }
        exporter("getOwnMetadataKeys", getOwnMetadataKeys);
        function deleteMetadata(metadataKey, target, propertyKey) {
          if (!IsObject(target))
            throw new TypeError();
          if (!IsUndefined(propertyKey))
            propertyKey = ToPropertyKey(propertyKey);
          var metadataMap = GetOrCreateMetadataMap(
            target,
            propertyKey,
            /*Create*/
            false
          );
          if (IsUndefined(metadataMap))
            return false;
          if (!metadataMap.delete(metadataKey))
            return false;
          if (metadataMap.size > 0)
            return true;
          var targetMetadata = Metadata.get(target);
          targetMetadata.delete(propertyKey);
          if (targetMetadata.size > 0)
            return true;
          Metadata.delete(target);
          return true;
        }
        exporter("deleteMetadata", deleteMetadata);
        function DecorateConstructor(decorators, target) {
          for (var i = decorators.length - 1; i >= 0; --i) {
            var decorator = decorators[i];
            var decorated = decorator(target);
            if (!IsUndefined(decorated) && !IsNull(decorated)) {
              if (!IsConstructor(decorated))
                throw new TypeError();
              target = decorated;
            }
          }
          return target;
        }
        function DecorateProperty(decorators, target, propertyKey, descriptor) {
          for (var i = decorators.length - 1; i >= 0; --i) {
            var decorator = decorators[i];
            var decorated = decorator(target, propertyKey, descriptor);
            if (!IsUndefined(decorated) && !IsNull(decorated)) {
              if (!IsObject(decorated))
                throw new TypeError();
              descriptor = decorated;
            }
          }
          return descriptor;
        }
        function GetOrCreateMetadataMap(O, P, Create) {
          var targetMetadata = Metadata.get(O);
          if (IsUndefined(targetMetadata)) {
            if (!Create)
              return void 0;
            targetMetadata = new _Map();
            Metadata.set(O, targetMetadata);
          }
          var metadataMap = targetMetadata.get(P);
          if (IsUndefined(metadataMap)) {
            if (!Create)
              return void 0;
            metadataMap = new _Map();
            targetMetadata.set(P, metadataMap);
          }
          return metadataMap;
        }
        function OrdinaryHasMetadata(MetadataKey, O, P) {
          var hasOwn2 = OrdinaryHasOwnMetadata(MetadataKey, O, P);
          if (hasOwn2)
            return true;
          var parent = OrdinaryGetPrototypeOf(O);
          if (!IsNull(parent))
            return OrdinaryHasMetadata(MetadataKey, parent, P);
          return false;
        }
        function OrdinaryHasOwnMetadata(MetadataKey, O, P) {
          var metadataMap = GetOrCreateMetadataMap(
            O,
            P,
            /*Create*/
            false
          );
          if (IsUndefined(metadataMap))
            return false;
          return ToBoolean(metadataMap.has(MetadataKey));
        }
        function OrdinaryGetMetadata(MetadataKey, O, P) {
          var hasOwn2 = OrdinaryHasOwnMetadata(MetadataKey, O, P);
          if (hasOwn2)
            return OrdinaryGetOwnMetadata(MetadataKey, O, P);
          var parent = OrdinaryGetPrototypeOf(O);
          if (!IsNull(parent))
            return OrdinaryGetMetadata(MetadataKey, parent, P);
          return void 0;
        }
        function OrdinaryGetOwnMetadata(MetadataKey, O, P) {
          var metadataMap = GetOrCreateMetadataMap(
            O,
            P,
            /*Create*/
            false
          );
          if (IsUndefined(metadataMap))
            return void 0;
          return metadataMap.get(MetadataKey);
        }
        function OrdinaryDefineOwnMetadata(MetadataKey, MetadataValue, O, P) {
          var metadataMap = GetOrCreateMetadataMap(
            O,
            P,
            /*Create*/
            true
          );
          metadataMap.set(MetadataKey, MetadataValue);
        }
        function OrdinaryMetadataKeys(O, P) {
          var ownKeys = OrdinaryOwnMetadataKeys(O, P);
          var parent = OrdinaryGetPrototypeOf(O);
          if (parent === null)
            return ownKeys;
          var parentKeys = OrdinaryMetadataKeys(parent, P);
          if (parentKeys.length <= 0)
            return ownKeys;
          if (ownKeys.length <= 0)
            return parentKeys;
          var set = new _Set();
          var keys = [];
          for (var _i = 0, ownKeys_1 = ownKeys; _i < ownKeys_1.length; _i++) {
            var key = ownKeys_1[_i];
            var hasKey = set.has(key);
            if (!hasKey) {
              set.add(key);
              keys.push(key);
            }
          }
          for (var _a = 0, parentKeys_1 = parentKeys; _a < parentKeys_1.length; _a++) {
            var key = parentKeys_1[_a];
            var hasKey = set.has(key);
            if (!hasKey) {
              set.add(key);
              keys.push(key);
            }
          }
          return keys;
        }
        function OrdinaryOwnMetadataKeys(O, P) {
          var keys = [];
          var metadataMap = GetOrCreateMetadataMap(
            O,
            P,
            /*Create*/
            false
          );
          if (IsUndefined(metadataMap))
            return keys;
          var keysObj = metadataMap.keys();
          var iterator = GetIterator(keysObj);
          var k = 0;
          while (true) {
            var next = IteratorStep(iterator);
            if (!next) {
              keys.length = k;
              return keys;
            }
            var nextValue = IteratorValue(next);
            try {
              keys[k] = nextValue;
            } catch (e) {
              try {
                IteratorClose(iterator);
              } finally {
                throw e;
              }
            }
            k++;
          }
        }
        function Type(x) {
          if (x === null)
            return 1;
          switch (typeof x) {
            case "undefined":
              return 0;
            case "boolean":
              return 2;
            case "string":
              return 3;
            case "symbol":
              return 4;
            case "number":
              return 5;
            case "object":
              return x === null ? 1 : 6;
            default:
              return 6;
          }
        }
        function IsUndefined(x) {
          return x === void 0;
        }
        function IsNull(x) {
          return x === null;
        }
        function IsSymbol(x) {
          return typeof x === "symbol";
        }
        function IsObject(x) {
          return typeof x === "object" ? x !== null : typeof x === "function";
        }
        function ToPrimitive(input, PreferredType) {
          switch (Type(input)) {
            case 0:
              return input;
            case 1:
              return input;
            case 2:
              return input;
            case 3:
              return input;
            case 4:
              return input;
            case 5:
              return input;
          }
          var hint = PreferredType === 3 ? "string" : PreferredType === 5 ? "number" : "default";
          var exoticToPrim = GetMethod(input, toPrimitiveSymbol);
          if (exoticToPrim !== void 0) {
            var result = exoticToPrim.call(input, hint);
            if (IsObject(result))
              throw new TypeError();
            return result;
          }
          return OrdinaryToPrimitive(input, hint === "default" ? "number" : hint);
        }
        function OrdinaryToPrimitive(O, hint) {
          if (hint === "string") {
            var toString_1 = O.toString;
            if (IsCallable(toString_1)) {
              var result = toString_1.call(O);
              if (!IsObject(result))
                return result;
            }
            var valueOf = O.valueOf;
            if (IsCallable(valueOf)) {
              var result = valueOf.call(O);
              if (!IsObject(result))
                return result;
            }
          } else {
            var valueOf = O.valueOf;
            if (IsCallable(valueOf)) {
              var result = valueOf.call(O);
              if (!IsObject(result))
                return result;
            }
            var toString_2 = O.toString;
            if (IsCallable(toString_2)) {
              var result = toString_2.call(O);
              if (!IsObject(result))
                return result;
            }
          }
          throw new TypeError();
        }
        function ToBoolean(argument) {
          return !!argument;
        }
        function ToString(argument) {
          return "" + argument;
        }
        function ToPropertyKey(argument) {
          var key = ToPrimitive(
            argument,
            3
            /* String */
          );
          if (IsSymbol(key))
            return key;
          return ToString(key);
        }
        function IsArray(argument) {
          return Array.isArray ? Array.isArray(argument) : argument instanceof Object ? argument instanceof Array : Object.prototype.toString.call(argument) === "[object Array]";
        }
        function IsCallable(argument) {
          return typeof argument === "function";
        }
        function IsConstructor(argument) {
          return typeof argument === "function";
        }
        function IsPropertyKey(argument) {
          switch (Type(argument)) {
            case 3:
              return true;
            case 4:
              return true;
            default:
              return false;
          }
        }
        function GetMethod(V, P) {
          var func = V[P];
          if (func === void 0 || func === null)
            return void 0;
          if (!IsCallable(func))
            throw new TypeError();
          return func;
        }
        function GetIterator(obj) {
          var method = GetMethod(obj, iteratorSymbol);
          if (!IsCallable(method))
            throw new TypeError();
          var iterator = method.call(obj);
          if (!IsObject(iterator))
            throw new TypeError();
          return iterator;
        }
        function IteratorValue(iterResult) {
          return iterResult.value;
        }
        function IteratorStep(iterator) {
          var result = iterator.next();
          return result.done ? false : result;
        }
        function IteratorClose(iterator) {
          var f = iterator["return"];
          if (f)
            f.call(iterator);
        }
        function OrdinaryGetPrototypeOf(O) {
          var proto = Object.getPrototypeOf(O);
          if (typeof O !== "function" || O === functionPrototype)
            return proto;
          if (proto !== functionPrototype)
            return proto;
          var prototype = O.prototype;
          var prototypeProto = prototype && Object.getPrototypeOf(prototype);
          if (prototypeProto == null || prototypeProto === Object.prototype)
            return proto;
          var constructor = prototypeProto.constructor;
          if (typeof constructor !== "function")
            return proto;
          if (constructor === O)
            return proto;
          return constructor;
        }
        function CreateMapPolyfill() {
          var cacheSentinel = {};
          var arraySentinel = [];
          var MapIterator = (
            /** @class */
            (function() {
              function MapIterator2(keys, values, selector) {
                this._index = 0;
                this._keys = keys;
                this._values = values;
                this._selector = selector;
              }
              MapIterator2.prototype["@@iterator"] = function() {
                return this;
              };
              MapIterator2.prototype[iteratorSymbol] = function() {
                return this;
              };
              MapIterator2.prototype.next = function() {
                var index = this._index;
                if (index >= 0 && index < this._keys.length) {
                  var result = this._selector(this._keys[index], this._values[index]);
                  if (index + 1 >= this._keys.length) {
                    this._index = -1;
                    this._keys = arraySentinel;
                    this._values = arraySentinel;
                  } else {
                    this._index++;
                  }
                  return { value: result, done: false };
                }
                return { value: void 0, done: true };
              };
              MapIterator2.prototype.throw = function(error) {
                if (this._index >= 0) {
                  this._index = -1;
                  this._keys = arraySentinel;
                  this._values = arraySentinel;
                }
                throw error;
              };
              MapIterator2.prototype.return = function(value) {
                if (this._index >= 0) {
                  this._index = -1;
                  this._keys = arraySentinel;
                  this._values = arraySentinel;
                }
                return { value, done: true };
              };
              return MapIterator2;
            })()
          );
          return (
            /** @class */
            (function() {
              function Map2() {
                this._keys = [];
                this._values = [];
                this._cacheKey = cacheSentinel;
                this._cacheIndex = -2;
              }
              Object.defineProperty(Map2.prototype, "size", {
                get: function() {
                  return this._keys.length;
                },
                enumerable: true,
                configurable: true
              });
              Map2.prototype.has = function(key) {
                return this._find(
                  key,
                  /*insert*/
                  false
                ) >= 0;
              };
              Map2.prototype.get = function(key) {
                var index = this._find(
                  key,
                  /*insert*/
                  false
                );
                return index >= 0 ? this._values[index] : void 0;
              };
              Map2.prototype.set = function(key, value) {
                var index = this._find(
                  key,
                  /*insert*/
                  true
                );
                this._values[index] = value;
                return this;
              };
              Map2.prototype.delete = function(key) {
                var index = this._find(
                  key,
                  /*insert*/
                  false
                );
                if (index >= 0) {
                  var size = this._keys.length;
                  for (var i = index + 1; i < size; i++) {
                    this._keys[i - 1] = this._keys[i];
                    this._values[i - 1] = this._values[i];
                  }
                  this._keys.length--;
                  this._values.length--;
                  if (key === this._cacheKey) {
                    this._cacheKey = cacheSentinel;
                    this._cacheIndex = -2;
                  }
                  return true;
                }
                return false;
              };
              Map2.prototype.clear = function() {
                this._keys.length = 0;
                this._values.length = 0;
                this._cacheKey = cacheSentinel;
                this._cacheIndex = -2;
              };
              Map2.prototype.keys = function() {
                return new MapIterator(this._keys, this._values, getKey);
              };
              Map2.prototype.values = function() {
                return new MapIterator(this._keys, this._values, getValue);
              };
              Map2.prototype.entries = function() {
                return new MapIterator(this._keys, this._values, getEntry);
              };
              Map2.prototype["@@iterator"] = function() {
                return this.entries();
              };
              Map2.prototype[iteratorSymbol] = function() {
                return this.entries();
              };
              Map2.prototype._find = function(key, insert) {
                if (this._cacheKey !== key) {
                  this._cacheIndex = this._keys.indexOf(this._cacheKey = key);
                }
                if (this._cacheIndex < 0 && insert) {
                  this._cacheIndex = this._keys.length;
                  this._keys.push(key);
                  this._values.push(void 0);
                }
                return this._cacheIndex;
              };
              return Map2;
            })()
          );
          function getKey(key, _) {
            return key;
          }
          function getValue(_, value) {
            return value;
          }
          function getEntry(key, value) {
            return [key, value];
          }
        }
        function CreateSetPolyfill() {
          return (
            /** @class */
            (function() {
              function Set2() {
                this._map = new _Map();
              }
              Object.defineProperty(Set2.prototype, "size", {
                get: function() {
                  return this._map.size;
                },
                enumerable: true,
                configurable: true
              });
              Set2.prototype.has = function(value) {
                return this._map.has(value);
              };
              Set2.prototype.add = function(value) {
                return this._map.set(value, value), this;
              };
              Set2.prototype.delete = function(value) {
                return this._map.delete(value);
              };
              Set2.prototype.clear = function() {
                this._map.clear();
              };
              Set2.prototype.keys = function() {
                return this._map.keys();
              };
              Set2.prototype.values = function() {
                return this._map.values();
              };
              Set2.prototype.entries = function() {
                return this._map.entries();
              };
              Set2.prototype["@@iterator"] = function() {
                return this.keys();
              };
              Set2.prototype[iteratorSymbol] = function() {
                return this.keys();
              };
              return Set2;
            })()
          );
        }
        function CreateWeakMapPolyfill() {
          var UUID_SIZE = 16;
          var keys = HashMap.create();
          var rootKey = CreateUniqueKey();
          return (
            /** @class */
            (function() {
              function WeakMap2() {
                this._key = CreateUniqueKey();
              }
              WeakMap2.prototype.has = function(target) {
                var table = GetOrCreateWeakMapTable(
                  target,
                  /*create*/
                  false
                );
                return table !== void 0 ? HashMap.has(table, this._key) : false;
              };
              WeakMap2.prototype.get = function(target) {
                var table = GetOrCreateWeakMapTable(
                  target,
                  /*create*/
                  false
                );
                return table !== void 0 ? HashMap.get(table, this._key) : void 0;
              };
              WeakMap2.prototype.set = function(target, value) {
                var table = GetOrCreateWeakMapTable(
                  target,
                  /*create*/
                  true
                );
                table[this._key] = value;
                return this;
              };
              WeakMap2.prototype.delete = function(target) {
                var table = GetOrCreateWeakMapTable(
                  target,
                  /*create*/
                  false
                );
                return table !== void 0 ? delete table[this._key] : false;
              };
              WeakMap2.prototype.clear = function() {
                this._key = CreateUniqueKey();
              };
              return WeakMap2;
            })()
          );
          function CreateUniqueKey() {
            var key;
            do
              key = "@@WeakMap@@" + CreateUUID();
            while (HashMap.has(keys, key));
            keys[key] = true;
            return key;
          }
          function GetOrCreateWeakMapTable(target, create) {
            if (!hasOwn.call(target, rootKey)) {
              if (!create)
                return void 0;
              Object.defineProperty(target, rootKey, { value: HashMap.create() });
            }
            return target[rootKey];
          }
          function FillRandomBytes(buffer, size) {
            for (var i = 0; i < size; ++i)
              buffer[i] = Math.random() * 255 | 0;
            return buffer;
          }
          function GenRandomBytes(size) {
            if (typeof Uint8Array === "function") {
              if (typeof crypto !== "undefined")
                return crypto.getRandomValues(new Uint8Array(size));
              if (typeof msCrypto !== "undefined")
                return msCrypto.getRandomValues(new Uint8Array(size));
              return FillRandomBytes(new Uint8Array(size), size);
            }
            return FillRandomBytes(new Array(size), size);
          }
          function CreateUUID() {
            var data = GenRandomBytes(UUID_SIZE);
            data[6] = data[6] & 79 | 64;
            data[8] = data[8] & 191 | 128;
            var result = "";
            for (var offset = 0; offset < UUID_SIZE; ++offset) {
              var byte = data[offset];
              if (offset === 4 || offset === 6 || offset === 8)
                result += "-";
              if (byte < 16)
                result += "0";
              result += byte.toString(16).toLowerCase();
            }
            return result;
          }
        }
        function MakeDictionary(obj) {
          obj.__ = void 0;
          delete obj.__;
          return obj;
        }
      });
    })(Reflect2 || (Reflect2 = {}));
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/exportable.js
var require_exportable = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/exportable.js"(exports) {
    "use strict";
    var __read = exports && exports.__read || function(o, n) {
      var m = typeof Symbol === "function" && o[Symbol.iterator];
      if (!m) return o;
      var i = m.call(o), r, ar = [], e;
      try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
      } catch (error) {
        e = { error };
      } finally {
        try {
          if (r && !r.done && (m = i["return"])) m.call(i);
        } finally {
          if (e) throw e.error;
        }
      }
      return ar;
    };
    var __spreadArray = exports && exports.__spreadArray || function(to, from, pack) {
      if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
          if (!ar) ar = Array.prototype.slice.call(from, 0, i);
          ar[i] = from[i];
        }
      }
      return to.concat(ar || Array.prototype.slice.call(from));
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.AutoExportable = exports.Parameter = exports.Field = exports.Exportable = exports.cloneObject = exports.cloneField = void 0;
    require_Reflect();
    function cloneField(v) {
      if (v === null || v === void 0) {
        return v;
      }
      if (Array.isArray(v)) {
        return v.map(cloneField);
      } else if (typeof v === "object") {
        if ("saveAsJSON" in v) {
          return v.saveAsJSON();
        }
        return Object.assign({}, v);
      }
      return v;
    }
    exports.cloneField = cloneField;
    function cloneObject(type) {
      var fields = [];
      for (var _i = 1; _i < arguments.length; _i++) {
        fields[_i - 1] = arguments[_i];
      }
      return function(obj) {
        var json = { type };
        fields.forEach(function(field2) {
          json[field2] = cloneField(obj[field2]);
        });
        return json;
      };
    }
    exports.cloneObject = cloneObject;
    function Exportable(specs) {
      return function(target) {
        target.prototype.saveAsJSON = function() {
          return specs.export(this);
        };
        target.fromJSON = function(json) {
          return specs.import(json);
        };
        return target;
      };
    }
    exports.Exportable = Exportable;
    var METADATA_CLASSNAME = /* @__PURE__ */ Symbol("bloom-filters:exportable:class-name");
    var METADATA_FIELDS = /* @__PURE__ */ Symbol("bloom-filters:exportable:fields");
    var METADATA_PARAMETERS = /* @__PURE__ */ Symbol("bloom-filters:exportable:constructor-parameters");
    function Field(exporter, importer) {
      if (exporter === void 0) {
        exporter = cloneField;
      }
      if (importer === void 0) {
        importer = function(v) {
          return v;
        };
      }
      return function(target, propertyKey) {
        var fields = [];
        if (Reflect.hasMetadata(METADATA_FIELDS, target)) {
          fields = Reflect.getMetadata(METADATA_FIELDS, target);
        }
        fields.push({
          name: propertyKey,
          exporter,
          importer
          // eslint-disable-line @typescript-eslint/no-non-null-assertion
        });
        Reflect.defineMetadata(METADATA_FIELDS, fields, target);
      };
    }
    exports.Field = Field;
    function Parameter(fieldName) {
      return function(target, propertyKey, parameterIndex) {
        var parameters = /* @__PURE__ */ new Map();
        if (Reflect.hasMetadata(METADATA_PARAMETERS, target)) {
          parameters = Reflect.getMetadata(METADATA_PARAMETERS, target);
        }
        parameters.set(fieldName, parameterIndex);
        Reflect.defineMetadata(METADATA_PARAMETERS, parameters, target);
      };
    }
    exports.Parameter = Parameter;
    function AutoExportable(className, otherFields) {
      if (otherFields === void 0) {
        otherFields = [];
      }
      return function(target) {
        Reflect.defineMetadata(METADATA_CLASSNAME, className, target.prototype);
        if (!Reflect.hasMetadata(METADATA_FIELDS, target.prototype) || otherFields.length === 0) {
          throw new SyntaxError("No exported fields declared when @AutoExportable is called");
        }
        if (!Reflect.hasMetadata(METADATA_PARAMETERS, target)) {
          Reflect.defineMetadata(METADATA_PARAMETERS, /* @__PURE__ */ new Map(), target);
        }
        target.prototype.saveAsJSON = function() {
          var _this = this;
          var json = {
            type: Reflect.getMetadata(METADATA_CLASSNAME, target.prototype)
          };
          var fields = Reflect.getMetadata(METADATA_FIELDS, target.prototype);
          fields.forEach(function(field2) {
            json[field2.name] = field2.exporter(_this[field2.name]);
          });
          otherFields.forEach(function(field2) {
            json[field2] = cloneField(_this[field2]);
          });
          return json;
        };
        target.fromJSON = function(json) {
          var className2 = Reflect.getMetadata(METADATA_CLASSNAME, target.prototype);
          var parameters = Reflect.getMetadata(METADATA_PARAMETERS, target);
          var fields = Reflect.getMetadata(METADATA_FIELDS, target.prototype);
          if (json.type !== className2) {
            throw new Error(
              "Cannot create an object ".concat(className2, ' from a JSON export with type "').concat(json.type, '"')
              // eslint-disable-line @typescript-eslint/restrict-template-expressions
            );
          }
          var constructorArgs = [];
          var copyFields = [];
          otherFields.map(function(name2) {
            return { name: name2, importer: function(v) {
              return v;
            } };
          }).concat(fields).forEach(function(field2) {
            if (!(field2.name in json)) {
              throw new Error(
                'Invalid import: required field "'.concat(field2, '" not found in JSON export "').concat(json, '"')
                // eslint-disable-line @typescript-eslint/restrict-template-expressions
              );
            }
            if (parameters.has(field2.name)) {
              constructorArgs[parameters.get(field2.name)] = field2.importer(json[field2.name]);
            } else {
              copyFields.push({
                name: field2.name,
                value: field2.importer(json[field2.name])
              });
            }
          });
          var obj = new (target.bind.apply(target, __spreadArray([void 0], __read(constructorArgs), false)))();
          copyFields.forEach(function(arg) {
            obj[arg.name] = arg.value;
          });
          return obj;
        };
      };
    }
    exports.AutoExportable = AutoExportable;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/formulas.js
var require_formulas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/formulas.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.optimalHashes = exports.optimalFilterSize = void 0;
    function optimalFilterSize(length, errorRate) {
      return Math.ceil(-(length * Math.log(errorRate) / Math.pow(Math.log(2), 2)));
    }
    exports.optimalFilterSize = optimalFilterSize;
    function optimalHashes(size, length) {
      return Math.ceil(size / length * Math.log(2));
    }
    exports.optimalHashes = optimalHashes;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/bloom-filter.js
var require_bloom_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/bloom-filter.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var bit_set_1 = __importDefault(require_bit_set());
    var exportable_1 = require_exportable();
    var formulas_1 = require_formulas();
    var BloomFilter = (
      /** @class */
      (function(_super) {
        __extends(BloomFilter2, _super);
        function BloomFilter2(size, nbHashes) {
          var _this = _super.call(this) || this;
          if (nbHashes < 1) {
            throw new Error("A BloomFilter cannot uses less than one hash function, while you tried to use ".concat(nbHashes, "."));
          }
          _this._size = size;
          _this._nbHashes = nbHashes;
          _this._filter = new bit_set_1.default(size);
          return _this;
        }
        BloomFilter_1 = BloomFilter2;
        BloomFilter2.create = function(nbItems, errorRate) {
          var size = (0, formulas_1.optimalFilterSize)(nbItems, errorRate);
          var hashes = (0, formulas_1.optimalHashes)(size, nbItems);
          return new this(size, hashes);
        };
        BloomFilter2.from = function(items, errorRate, seed) {
          var array = Array.from(items);
          var filter = BloomFilter_1.create(array.length, errorRate);
          if (typeof seed === "number") {
            filter.seed = seed;
          }
          array.forEach(function(element) {
            return filter.add(element);
          });
          return filter;
        };
        Object.defineProperty(BloomFilter2.prototype, "size", {
          /**
           * Get the optimal size of the filter
           * @return The size of the filter
           */
          get: function() {
            return this._size;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(BloomFilter2.prototype, "length", {
          /**
           * Get the number of bits currently set in the filter
           * @return The filter length
           */
          get: function() {
            return this._filter.bitCount();
          },
          enumerable: false,
          configurable: true
        });
        BloomFilter2.prototype.add = function(element) {
          var indexes = this._hashing.getIndexes(element, this._size, this._nbHashes, this.seed);
          for (var i = 0; i < indexes.length; i++) {
            this._filter.add(indexes[i]);
          }
        };
        BloomFilter2.prototype.has = function(element) {
          var indexes = this._hashing.getIndexes(element, this._size, this._nbHashes, this.seed);
          for (var i = 0; i < indexes.length; i++) {
            if (!this._filter.has(indexes[i])) {
              return false;
            }
          }
          return true;
        };
        BloomFilter2.prototype.rate = function() {
          return Math.pow(1 - Math.exp(-this.length / this._size), this._nbHashes);
        };
        BloomFilter2.prototype.equals = function(other) {
          if (this._size !== other._size || this._nbHashes !== other._nbHashes) {
            return false;
          }
          return this._filter.equals(other._filter);
        };
        var BloomFilter_1;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], BloomFilter2.prototype, "_size", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], BloomFilter2.prototype, "_nbHashes", void 0);
        __decorate([
          (0, exportable_1.Field)(function(f) {
            return f.export();
          }, function(data) {
            if (Array.isArray(data)) {
              var bs_1 = new bit_set_1.default(data.length);
              data.forEach(function(val, index) {
                if (val !== 0) {
                  bs_1.add(index);
                }
              });
              return bs_1;
            } else {
              return bit_set_1.default.import(data);
            }
          }),
          __metadata(
            "design:type",
            bit_set_1.default
            /**
             * Constructor
             * @param size - The number of cells
             * @param nbHashes - The number of hash functions used
             */
          )
        ], BloomFilter2.prototype, "_filter", void 0);
        BloomFilter2 = BloomFilter_1 = __decorate([
          (0, exportable_1.AutoExportable)("BloomFilter", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_size")),
          __param(1, (0, exportable_1.Parameter)("_nbHashes")),
          __metadata("design:paramtypes", [Number, Number])
        ], BloomFilter2);
        return BloomFilter2;
      })(base_filter_1.default)
    );
    exports.default = BloomFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/long@5.3.2/node_modules/long/umd/index.js
var require_umd = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/long@5.3.2/node_modules/long/umd/index.js"(exports, module) {
    (function(global2, factory) {
      function preferDefault(exports2) {
        return exports2.default || exports2;
      }
      if (typeof define === "function" && define.amd) {
        define([], function() {
          var exports2 = {};
          factory(exports2);
          return preferDefault(exports2);
        });
      } else if (typeof exports === "object") {
        factory(exports);
        if (typeof module === "object") module.exports = preferDefault(exports);
      } else {
        (function() {
          var exports2 = {};
          factory(exports2);
          global2.Long = preferDefault(exports2);
        })();
      }
    })(
      typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : exports,
      function(_exports) {
        "use strict";
        Object.defineProperty(_exports, "__esModule", {
          value: true
        });
        _exports.default = void 0;
        var wasm = null;
        try {
          wasm = new WebAssembly.Instance(
            new WebAssembly.Module(
              new Uint8Array([
                // \0asm
                0,
                97,
                115,
                109,
                // version 1
                1,
                0,
                0,
                0,
                // section "type"
                1,
                13,
                2,
                // 0, () => i32
                96,
                0,
                1,
                127,
                // 1, (i32, i32, i32, i32) => i32
                96,
                4,
                127,
                127,
                127,
                127,
                1,
                127,
                // section "function"
                3,
                7,
                6,
                // 0, type 0
                0,
                // 1, type 1
                1,
                // 2, type 1
                1,
                // 3, type 1
                1,
                // 4, type 1
                1,
                // 5, type 1
                1,
                // section "global"
                6,
                6,
                1,
                // 0, "high", mutable i32
                127,
                1,
                65,
                0,
                11,
                // section "export"
                7,
                50,
                6,
                // 0, "mul"
                3,
                109,
                117,
                108,
                0,
                1,
                // 1, "div_s"
                5,
                100,
                105,
                118,
                95,
                115,
                0,
                2,
                // 2, "div_u"
                5,
                100,
                105,
                118,
                95,
                117,
                0,
                3,
                // 3, "rem_s"
                5,
                114,
                101,
                109,
                95,
                115,
                0,
                4,
                // 4, "rem_u"
                5,
                114,
                101,
                109,
                95,
                117,
                0,
                5,
                // 5, "get_high"
                8,
                103,
                101,
                116,
                95,
                104,
                105,
                103,
                104,
                0,
                0,
                // section "code"
                10,
                191,
                1,
                6,
                // 0, "get_high"
                4,
                0,
                35,
                0,
                11,
                // 1, "mul"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                126,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 2, "div_s"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                127,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 3, "div_u"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                128,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 4, "rem_s"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                129,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11,
                // 5, "rem_u"
                36,
                1,
                1,
                126,
                32,
                0,
                173,
                32,
                1,
                173,
                66,
                32,
                134,
                132,
                32,
                2,
                173,
                32,
                3,
                173,
                66,
                32,
                134,
                132,
                130,
                34,
                4,
                66,
                32,
                135,
                167,
                36,
                0,
                32,
                4,
                167,
                11
              ])
            ),
            {}
          ).exports;
        } catch {
        }
        function Long(low, high, unsigned) {
          this.low = low | 0;
          this.high = high | 0;
          this.unsigned = !!unsigned;
        }
        Long.prototype.__isLong__;
        Object.defineProperty(Long.prototype, "__isLong__", {
          value: true
        });
        function isLong(obj) {
          return (obj && obj["__isLong__"]) === true;
        }
        function ctz32(value) {
          var c = Math.clz32(value & -value);
          return value ? 31 - c : c;
        }
        Long.isLong = isLong;
        var INT_CACHE = {};
        var UINT_CACHE = {};
        function fromInt(value, unsigned) {
          var obj, cachedObj, cache;
          if (unsigned) {
            value >>>= 0;
            if (cache = 0 <= value && value < 256) {
              cachedObj = UINT_CACHE[value];
              if (cachedObj) return cachedObj;
            }
            obj = fromBits(value, 0, true);
            if (cache) UINT_CACHE[value] = obj;
            return obj;
          } else {
            value |= 0;
            if (cache = -128 <= value && value < 128) {
              cachedObj = INT_CACHE[value];
              if (cachedObj) return cachedObj;
            }
            obj = fromBits(value, value < 0 ? -1 : 0, false);
            if (cache) INT_CACHE[value] = obj;
            return obj;
          }
        }
        Long.fromInt = fromInt;
        function fromNumber(value, unsigned) {
          if (isNaN(value)) return unsigned ? UZERO : ZERO;
          if (unsigned) {
            if (value < 0) return UZERO;
            if (value >= TWO_PWR_64_DBL) return MAX_UNSIGNED_VALUE;
          } else {
            if (value <= -TWO_PWR_63_DBL) return MIN_VALUE;
            if (value + 1 >= TWO_PWR_63_DBL) return MAX_VALUE2;
          }
          if (value < 0) return fromNumber(-value, unsigned).neg();
          return fromBits(
            value % TWO_PWR_32_DBL | 0,
            value / TWO_PWR_32_DBL | 0,
            unsigned
          );
        }
        Long.fromNumber = fromNumber;
        function fromBits(lowBits, highBits, unsigned) {
          return new Long(lowBits, highBits, unsigned);
        }
        Long.fromBits = fromBits;
        var pow_dbl = Math.pow;
        function fromString(str, unsigned, radix) {
          if (str.length === 0) throw Error("empty string");
          if (typeof unsigned === "number") {
            radix = unsigned;
            unsigned = false;
          } else {
            unsigned = !!unsigned;
          }
          if (str === "NaN" || str === "Infinity" || str === "+Infinity" || str === "-Infinity")
            return unsigned ? UZERO : ZERO;
          radix = radix || 10;
          if (radix < 2 || 36 < radix) throw RangeError("radix");
          var p;
          if ((p = str.indexOf("-")) > 0) throw Error("interior hyphen");
          else if (p === 0) {
            return fromString(str.substring(1), unsigned, radix).neg();
          }
          var radixToPower = fromNumber(pow_dbl(radix, 8));
          var result = ZERO;
          for (var i = 0; i < str.length; i += 8) {
            var size = Math.min(8, str.length - i), value = parseInt(str.substring(i, i + size), radix);
            if (size < 8) {
              var power = fromNumber(pow_dbl(radix, size));
              result = result.mul(power).add(fromNumber(value));
            } else {
              result = result.mul(radixToPower);
              result = result.add(fromNumber(value));
            }
          }
          result.unsigned = unsigned;
          return result;
        }
        Long.fromString = fromString;
        function fromValue(val, unsigned) {
          if (typeof val === "number") return fromNumber(val, unsigned);
          if (typeof val === "string") return fromString(val, unsigned);
          return fromBits(
            val.low,
            val.high,
            typeof unsigned === "boolean" ? unsigned : val.unsigned
          );
        }
        Long.fromValue = fromValue;
        var TWO_PWR_16_DBL = 1 << 16;
        var TWO_PWR_24_DBL = 1 << 24;
        var TWO_PWR_32_DBL = TWO_PWR_16_DBL * TWO_PWR_16_DBL;
        var TWO_PWR_64_DBL = TWO_PWR_32_DBL * TWO_PWR_32_DBL;
        var TWO_PWR_63_DBL = TWO_PWR_64_DBL / 2;
        var TWO_PWR_24 = fromInt(TWO_PWR_24_DBL);
        var ZERO = fromInt(0);
        Long.ZERO = ZERO;
        var UZERO = fromInt(0, true);
        Long.UZERO = UZERO;
        var ONE = fromInt(1);
        Long.ONE = ONE;
        var UONE = fromInt(1, true);
        Long.UONE = UONE;
        var NEG_ONE = fromInt(-1);
        Long.NEG_ONE = NEG_ONE;
        var MAX_VALUE2 = fromBits(4294967295 | 0, 2147483647 | 0, false);
        Long.MAX_VALUE = MAX_VALUE2;
        var MAX_UNSIGNED_VALUE = fromBits(4294967295 | 0, 4294967295 | 0, true);
        Long.MAX_UNSIGNED_VALUE = MAX_UNSIGNED_VALUE;
        var MIN_VALUE = fromBits(0, 2147483648 | 0, false);
        Long.MIN_VALUE = MIN_VALUE;
        var LongPrototype = Long.prototype;
        LongPrototype.toInt = function toInt() {
          return this.unsigned ? this.low >>> 0 : this.low;
        };
        LongPrototype.toNumber = function toNumber() {
          if (this.unsigned)
            return (this.high >>> 0) * TWO_PWR_32_DBL + (this.low >>> 0);
          return this.high * TWO_PWR_32_DBL + (this.low >>> 0);
        };
        LongPrototype.toString = function toString(radix) {
          radix = radix || 10;
          if (radix < 2 || 36 < radix) throw RangeError("radix");
          if (this.isZero()) return "0";
          if (this.isNegative()) {
            if (this.eq(MIN_VALUE)) {
              var radixLong = fromNumber(radix), div = this.div(radixLong), rem1 = div.mul(radixLong).sub(this);
              return div.toString(radix) + rem1.toInt().toString(radix);
            } else return "-" + this.neg().toString(radix);
          }
          var radixToPower = fromNumber(pow_dbl(radix, 6), this.unsigned), rem = this;
          var result = "";
          while (true) {
            var remDiv = rem.div(radixToPower), intval = rem.sub(remDiv.mul(radixToPower)).toInt() >>> 0, digits = intval.toString(radix);
            rem = remDiv;
            if (rem.isZero()) return digits + result;
            else {
              while (digits.length < 6) digits = "0" + digits;
              result = "" + digits + result;
            }
          }
        };
        LongPrototype.getHighBits = function getHighBits() {
          return this.high;
        };
        LongPrototype.getHighBitsUnsigned = function getHighBitsUnsigned() {
          return this.high >>> 0;
        };
        LongPrototype.getLowBits = function getLowBits() {
          return this.low;
        };
        LongPrototype.getLowBitsUnsigned = function getLowBitsUnsigned() {
          return this.low >>> 0;
        };
        LongPrototype.getNumBitsAbs = function getNumBitsAbs() {
          if (this.isNegative())
            return this.eq(MIN_VALUE) ? 64 : this.neg().getNumBitsAbs();
          var val = this.high != 0 ? this.high : this.low;
          for (var bit = 31; bit > 0; bit--) if ((val & 1 << bit) != 0) break;
          return this.high != 0 ? bit + 33 : bit + 1;
        };
        LongPrototype.isSafeInteger = function isSafeInteger() {
          var top11Bits = this.high >> 21;
          if (!top11Bits) return true;
          if (this.unsigned) return false;
          return top11Bits === -1 && !(this.low === 0 && this.high === -2097152);
        };
        LongPrototype.isZero = function isZero() {
          return this.high === 0 && this.low === 0;
        };
        LongPrototype.eqz = LongPrototype.isZero;
        LongPrototype.isNegative = function isNegative() {
          return !this.unsigned && this.high < 0;
        };
        LongPrototype.isPositive = function isPositive() {
          return this.unsigned || this.high >= 0;
        };
        LongPrototype.isOdd = function isOdd() {
          return (this.low & 1) === 1;
        };
        LongPrototype.isEven = function isEven() {
          return (this.low & 1) === 0;
        };
        LongPrototype.equals = function equals(other) {
          if (!isLong(other)) other = fromValue(other);
          if (this.unsigned !== other.unsigned && this.high >>> 31 === 1 && other.high >>> 31 === 1)
            return false;
          return this.high === other.high && this.low === other.low;
        };
        LongPrototype.eq = LongPrototype.equals;
        LongPrototype.notEquals = function notEquals(other) {
          return !this.eq(
            /* validates */
            other
          );
        };
        LongPrototype.neq = LongPrototype.notEquals;
        LongPrototype.ne = LongPrototype.notEquals;
        LongPrototype.lessThan = function lessThan(other) {
          return this.comp(
            /* validates */
            other
          ) < 0;
        };
        LongPrototype.lt = LongPrototype.lessThan;
        LongPrototype.lessThanOrEqual = function lessThanOrEqual(other) {
          return this.comp(
            /* validates */
            other
          ) <= 0;
        };
        LongPrototype.lte = LongPrototype.lessThanOrEqual;
        LongPrototype.le = LongPrototype.lessThanOrEqual;
        LongPrototype.greaterThan = function greaterThan(other) {
          return this.comp(
            /* validates */
            other
          ) > 0;
        };
        LongPrototype.gt = LongPrototype.greaterThan;
        LongPrototype.greaterThanOrEqual = function greaterThanOrEqual(other) {
          return this.comp(
            /* validates */
            other
          ) >= 0;
        };
        LongPrototype.gte = LongPrototype.greaterThanOrEqual;
        LongPrototype.ge = LongPrototype.greaterThanOrEqual;
        LongPrototype.compare = function compare(other) {
          if (!isLong(other)) other = fromValue(other);
          if (this.eq(other)) return 0;
          var thisNeg = this.isNegative(), otherNeg = other.isNegative();
          if (thisNeg && !otherNeg) return -1;
          if (!thisNeg && otherNeg) return 1;
          if (!this.unsigned) return this.sub(other).isNegative() ? -1 : 1;
          return other.high >>> 0 > this.high >>> 0 || other.high === this.high && other.low >>> 0 > this.low >>> 0 ? -1 : 1;
        };
        LongPrototype.comp = LongPrototype.compare;
        LongPrototype.negate = function negate() {
          if (!this.unsigned && this.eq(MIN_VALUE)) return MIN_VALUE;
          return this.not().add(ONE);
        };
        LongPrototype.neg = LongPrototype.negate;
        LongPrototype.add = function add(addend) {
          if (!isLong(addend)) addend = fromValue(addend);
          var a48 = this.high >>> 16;
          var a32 = this.high & 65535;
          var a16 = this.low >>> 16;
          var a00 = this.low & 65535;
          var b48 = addend.high >>> 16;
          var b32 = addend.high & 65535;
          var b16 = addend.low >>> 16;
          var b00 = addend.low & 65535;
          var c48 = 0, c32 = 0, c16 = 0, c00 = 0;
          c00 += a00 + b00;
          c16 += c00 >>> 16;
          c00 &= 65535;
          c16 += a16 + b16;
          c32 += c16 >>> 16;
          c16 &= 65535;
          c32 += a32 + b32;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c48 += a48 + b48;
          c48 &= 65535;
          return fromBits(c16 << 16 | c00, c48 << 16 | c32, this.unsigned);
        };
        LongPrototype.subtract = function subtract(subtrahend) {
          if (!isLong(subtrahend)) subtrahend = fromValue(subtrahend);
          return this.add(subtrahend.neg());
        };
        LongPrototype.sub = LongPrototype.subtract;
        LongPrototype.multiply = function multiply(multiplier) {
          if (this.isZero()) return this;
          if (!isLong(multiplier)) multiplier = fromValue(multiplier);
          if (wasm) {
            var low = wasm["mul"](
              this.low,
              this.high,
              multiplier.low,
              multiplier.high
            );
            return fromBits(low, wasm["get_high"](), this.unsigned);
          }
          if (multiplier.isZero()) return this.unsigned ? UZERO : ZERO;
          if (this.eq(MIN_VALUE)) return multiplier.isOdd() ? MIN_VALUE : ZERO;
          if (multiplier.eq(MIN_VALUE)) return this.isOdd() ? MIN_VALUE : ZERO;
          if (this.isNegative()) {
            if (multiplier.isNegative()) return this.neg().mul(multiplier.neg());
            else return this.neg().mul(multiplier).neg();
          } else if (multiplier.isNegative())
            return this.mul(multiplier.neg()).neg();
          if (this.lt(TWO_PWR_24) && multiplier.lt(TWO_PWR_24))
            return fromNumber(
              this.toNumber() * multiplier.toNumber(),
              this.unsigned
            );
          var a48 = this.high >>> 16;
          var a32 = this.high & 65535;
          var a16 = this.low >>> 16;
          var a00 = this.low & 65535;
          var b48 = multiplier.high >>> 16;
          var b32 = multiplier.high & 65535;
          var b16 = multiplier.low >>> 16;
          var b00 = multiplier.low & 65535;
          var c48 = 0, c32 = 0, c16 = 0, c00 = 0;
          c00 += a00 * b00;
          c16 += c00 >>> 16;
          c00 &= 65535;
          c16 += a16 * b00;
          c32 += c16 >>> 16;
          c16 &= 65535;
          c16 += a00 * b16;
          c32 += c16 >>> 16;
          c16 &= 65535;
          c32 += a32 * b00;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c32 += a16 * b16;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c32 += a00 * b32;
          c48 += c32 >>> 16;
          c32 &= 65535;
          c48 += a48 * b00 + a32 * b16 + a16 * b32 + a00 * b48;
          c48 &= 65535;
          return fromBits(c16 << 16 | c00, c48 << 16 | c32, this.unsigned);
        };
        LongPrototype.mul = LongPrototype.multiply;
        LongPrototype.divide = function divide(divisor) {
          if (!isLong(divisor)) divisor = fromValue(divisor);
          if (divisor.isZero()) throw Error("division by zero");
          if (wasm) {
            if (!this.unsigned && this.high === -2147483648 && divisor.low === -1 && divisor.high === -1) {
              return this;
            }
            var low = (this.unsigned ? wasm["div_u"] : wasm["div_s"])(
              this.low,
              this.high,
              divisor.low,
              divisor.high
            );
            return fromBits(low, wasm["get_high"](), this.unsigned);
          }
          if (this.isZero()) return this.unsigned ? UZERO : ZERO;
          var approx, rem, res;
          if (!this.unsigned) {
            if (this.eq(MIN_VALUE)) {
              if (divisor.eq(ONE) || divisor.eq(NEG_ONE))
                return MIN_VALUE;
              else if (divisor.eq(MIN_VALUE)) return ONE;
              else {
                var halfThis = this.shr(1);
                approx = halfThis.div(divisor).shl(1);
                if (approx.eq(ZERO)) {
                  return divisor.isNegative() ? ONE : NEG_ONE;
                } else {
                  rem = this.sub(divisor.mul(approx));
                  res = approx.add(rem.div(divisor));
                  return res;
                }
              }
            } else if (divisor.eq(MIN_VALUE)) return this.unsigned ? UZERO : ZERO;
            if (this.isNegative()) {
              if (divisor.isNegative()) return this.neg().div(divisor.neg());
              return this.neg().div(divisor).neg();
            } else if (divisor.isNegative()) return this.div(divisor.neg()).neg();
            res = ZERO;
          } else {
            if (!divisor.unsigned) divisor = divisor.toUnsigned();
            if (divisor.gt(this)) return UZERO;
            if (divisor.gt(this.shru(1)))
              return UONE;
            res = UZERO;
          }
          rem = this;
          while (rem.gte(divisor)) {
            approx = Math.max(1, Math.floor(rem.toNumber() / divisor.toNumber()));
            var log2 = Math.ceil(Math.log(approx) / Math.LN2), delta = log2 <= 48 ? 1 : pow_dbl(2, log2 - 48), approxRes = fromNumber(approx), approxRem = approxRes.mul(divisor);
            while (approxRem.isNegative() || approxRem.gt(rem)) {
              approx -= delta;
              approxRes = fromNumber(approx, this.unsigned);
              approxRem = approxRes.mul(divisor);
            }
            if (approxRes.isZero()) approxRes = ONE;
            res = res.add(approxRes);
            rem = rem.sub(approxRem);
          }
          return res;
        };
        LongPrototype.div = LongPrototype.divide;
        LongPrototype.modulo = function modulo(divisor) {
          if (!isLong(divisor)) divisor = fromValue(divisor);
          if (wasm) {
            var low = (this.unsigned ? wasm["rem_u"] : wasm["rem_s"])(
              this.low,
              this.high,
              divisor.low,
              divisor.high
            );
            return fromBits(low, wasm["get_high"](), this.unsigned);
          }
          return this.sub(this.div(divisor).mul(divisor));
        };
        LongPrototype.mod = LongPrototype.modulo;
        LongPrototype.rem = LongPrototype.modulo;
        LongPrototype.not = function not() {
          return fromBits(~this.low, ~this.high, this.unsigned);
        };
        LongPrototype.countLeadingZeros = function countLeadingZeros() {
          return this.high ? Math.clz32(this.high) : Math.clz32(this.low) + 32;
        };
        LongPrototype.clz = LongPrototype.countLeadingZeros;
        LongPrototype.countTrailingZeros = function countTrailingZeros() {
          return this.low ? ctz32(this.low) : ctz32(this.high) + 32;
        };
        LongPrototype.ctz = LongPrototype.countTrailingZeros;
        LongPrototype.and = function and(other) {
          if (!isLong(other)) other = fromValue(other);
          return fromBits(
            this.low & other.low,
            this.high & other.high,
            this.unsigned
          );
        };
        LongPrototype.or = function or(other) {
          if (!isLong(other)) other = fromValue(other);
          return fromBits(
            this.low | other.low,
            this.high | other.high,
            this.unsigned
          );
        };
        LongPrototype.xor = function xor(other) {
          if (!isLong(other)) other = fromValue(other);
          return fromBits(
            this.low ^ other.low,
            this.high ^ other.high,
            this.unsigned
          );
        };
        LongPrototype.shiftLeft = function shiftLeft(numBits) {
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          else if (numBits < 32)
            return fromBits(
              this.low << numBits,
              this.high << numBits | this.low >>> 32 - numBits,
              this.unsigned
            );
          else return fromBits(0, this.low << numBits - 32, this.unsigned);
        };
        LongPrototype.shl = LongPrototype.shiftLeft;
        LongPrototype.shiftRight = function shiftRight(numBits) {
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          else if (numBits < 32)
            return fromBits(
              this.low >>> numBits | this.high << 32 - numBits,
              this.high >> numBits,
              this.unsigned
            );
          else
            return fromBits(
              this.high >> numBits - 32,
              this.high >= 0 ? 0 : -1,
              this.unsigned
            );
        };
        LongPrototype.shr = LongPrototype.shiftRight;
        LongPrototype.shiftRightUnsigned = function shiftRightUnsigned(numBits) {
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          if (numBits < 32)
            return fromBits(
              this.low >>> numBits | this.high << 32 - numBits,
              this.high >>> numBits,
              this.unsigned
            );
          if (numBits === 32) return fromBits(this.high, 0, this.unsigned);
          return fromBits(this.high >>> numBits - 32, 0, this.unsigned);
        };
        LongPrototype.shru = LongPrototype.shiftRightUnsigned;
        LongPrototype.shr_u = LongPrototype.shiftRightUnsigned;
        LongPrototype.rotateLeft = function rotateLeft(numBits) {
          var b;
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          if (numBits === 32) return fromBits(this.high, this.low, this.unsigned);
          if (numBits < 32) {
            b = 32 - numBits;
            return fromBits(
              this.low << numBits | this.high >>> b,
              this.high << numBits | this.low >>> b,
              this.unsigned
            );
          }
          numBits -= 32;
          b = 32 - numBits;
          return fromBits(
            this.high << numBits | this.low >>> b,
            this.low << numBits | this.high >>> b,
            this.unsigned
          );
        };
        LongPrototype.rotl = LongPrototype.rotateLeft;
        LongPrototype.rotateRight = function rotateRight(numBits) {
          var b;
          if (isLong(numBits)) numBits = numBits.toInt();
          if ((numBits &= 63) === 0) return this;
          if (numBits === 32) return fromBits(this.high, this.low, this.unsigned);
          if (numBits < 32) {
            b = 32 - numBits;
            return fromBits(
              this.high << b | this.low >>> numBits,
              this.low << b | this.high >>> numBits,
              this.unsigned
            );
          }
          numBits -= 32;
          b = 32 - numBits;
          return fromBits(
            this.low << b | this.high >>> numBits,
            this.high << b | this.low >>> numBits,
            this.unsigned
          );
        };
        LongPrototype.rotr = LongPrototype.rotateRight;
        LongPrototype.toSigned = function toSigned() {
          if (!this.unsigned) return this;
          return fromBits(this.low, this.high, false);
        };
        LongPrototype.toUnsigned = function toUnsigned() {
          if (this.unsigned) return this;
          return fromBits(this.low, this.high, true);
        };
        LongPrototype.toBytes = function toBytes(le) {
          return le ? this.toBytesLE() : this.toBytesBE();
        };
        LongPrototype.toBytesLE = function toBytesLE() {
          var hi = this.high, lo = this.low;
          return [
            lo & 255,
            lo >>> 8 & 255,
            lo >>> 16 & 255,
            lo >>> 24,
            hi & 255,
            hi >>> 8 & 255,
            hi >>> 16 & 255,
            hi >>> 24
          ];
        };
        LongPrototype.toBytesBE = function toBytesBE() {
          var hi = this.high, lo = this.low;
          return [
            hi >>> 24,
            hi >>> 16 & 255,
            hi >>> 8 & 255,
            hi & 255,
            lo >>> 24,
            lo >>> 16 & 255,
            lo >>> 8 & 255,
            lo & 255
          ];
        };
        Long.fromBytes = function fromBytes(bytes, unsigned, le) {
          return le ? Long.fromBytesLE(bytes, unsigned) : Long.fromBytesBE(bytes, unsigned);
        };
        Long.fromBytesLE = function fromBytesLE(bytes, unsigned) {
          return new Long(
            bytes[0] | bytes[1] << 8 | bytes[2] << 16 | bytes[3] << 24,
            bytes[4] | bytes[5] << 8 | bytes[6] << 16 | bytes[7] << 24,
            unsigned
          );
        };
        Long.fromBytesBE = function fromBytesBE(bytes, unsigned) {
          return new Long(
            bytes[4] << 24 | bytes[5] << 16 | bytes[6] << 8 | bytes[7],
            bytes[0] << 24 | bytes[1] << 16 | bytes[2] << 8 | bytes[3],
            unsigned
          );
        };
        if (typeof BigInt === "function") {
          Long.fromBigInt = function fromBigInt(value, unsigned) {
            var lowBits = Number(BigInt.asIntN(32, value));
            var highBits = Number(BigInt.asIntN(32, value >> BigInt(32)));
            return fromBits(lowBits, highBits, unsigned);
          };
          Long.fromValue = function fromValueWithBigInt(value, unsigned) {
            if (typeof value === "bigint") return Long.fromBigInt(value, unsigned);
            return fromValue(value, unsigned);
          };
          LongPrototype.toBigInt = function toBigInt() {
            var lowBigInt = BigInt(this.low >>> 0);
            var highBigInt = BigInt(this.unsigned ? this.high >>> 0 : this.high);
            return highBigInt << BigInt(32) | lowBigInt;
          };
        }
        var _default = _exports.default = Long;
      }
    );
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/xor-filter.js
var require_xor_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/xor-filter.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    var xxhashjs_1 = __importDefault(require_lib());
    var long_1 = __importDefault(require_umd());
    var base64_arraybuffer_1 = require_base64_arraybuffer_umd();
    var CONSTANTS = /* @__PURE__ */ new Map();
    CONSTANTS.set(8, 255);
    CONSTANTS.set(16, 65535);
    var XorFilter = (
      /** @class */
      (function(_super) {
        __extends(XorFilter2, _super);
        function XorFilter2(size, bits_per_fingerprint) {
          var _this = _super.call(this) || this;
          _this.ALLOWED_FINGERPRINT_SIZES = [8, 16];
          _this.HASHES = 3;
          _this.OFFSET = 32;
          _this.FACTOR_TIMES_100 = 123;
          _this._bits = 8;
          if (!Buffer) {
            throw new Error(utils_1.BufferError);
          }
          if (bits_per_fingerprint) {
            if (!_this.ALLOWED_FINGERPRINT_SIZES.includes(bits_per_fingerprint)) {
              throw new Error("bits_per_fingerprint parameter must be one of: [".concat(_this.ALLOWED_FINGERPRINT_SIZES.join(","), "], got: ").concat(bits_per_fingerprint));
            }
            _this._bits = bits_per_fingerprint;
          }
          if (size <= 0) {
            throw new Error("a XorFilter must be calibrated for a given number of elements");
          }
          _this._size = size;
          var arrayLength = _this._getOptimalFilterSize(_this._size);
          _this._blockLength = arrayLength / _this.HASHES;
          _this._filter = (0, utils_1.allocateArray)(arrayLength, function() {
            return Buffer.allocUnsafe(_this._bits / 8).fill(0);
          });
          return _this;
        }
        XorFilter_1 = XorFilter2;
        XorFilter2.prototype.has = function(element) {
          var hash = this._hash64(element instanceof long_1.default ? element : this._hashable_to_long(element, this.seed), this.seed);
          var fingerprint = this._fingerprint(hash).toInt();
          var r0 = long_1.default.fromInt(hash.toInt());
          var r1 = long_1.default.fromInt(hash.rotl(21).toInt());
          var r2 = long_1.default.fromInt(hash.rotl(42).toInt());
          var h0 = this._reduce(r0, this._blockLength);
          var h1 = this._reduce(r1, this._blockLength) + this._blockLength;
          var h2 = this._reduce(r2, this._blockLength) + 2 * this._blockLength;
          var l0 = this._readBuffer(this._filter[h0]);
          var l1 = this._readBuffer(this._filter[h1]);
          var l2 = this._readBuffer(this._filter[h2]);
          var xored = fingerprint ^ l0 ^ l1 ^ l2;
          var constant = CONSTANTS.get(this._bits);
          return (xored & constant) === 0;
        };
        XorFilter2.prototype.add = function(elements) {
          if (elements.length !== this._size) {
            throw new Error("This filter has been created for exactly ".concat(this._size, " elements"));
          } else {
            this._create(elements, this._filter.length);
          }
        };
        XorFilter2.prototype.equals = function(filter) {
          if (this.seed !== filter.seed) {
            return false;
          }
          if (this._bits !== filter._bits) {
            return false;
          }
          if (this._size !== filter._size) {
            return false;
          }
          var broken = true;
          var i = 0;
          while (broken && i < this._filter.length) {
            if (!filter._filter[i].equals(this._filter[i])) {
              broken = false;
            } else {
              i++;
            }
          }
          return broken;
        };
        XorFilter2.create = function(elements, bits_per_fingerprint) {
          var a = new XorFilter_1(elements.length, bits_per_fingerprint);
          a.add(elements);
          return a;
        };
        XorFilter2.prototype._getOptimalFilterSize = function(size) {
          var s = long_1.default.ONE.multiply(this.FACTOR_TIMES_100).multiply(size).divide(100).add(this.OFFSET);
          return s.add(-s.mod(this.HASHES)).toInt();
        };
        XorFilter2.prototype._readBuffer = function(buffer) {
          var val;
          switch (this._bits) {
            case 16:
              val = buffer.readInt16LE();
              break;
            case 8:
            default:
              val = buffer.readInt8();
              break;
          }
          return val;
        };
        XorFilter2.prototype._fingerprint = function(hash) {
          return hash.and((1 << this._bits) - 1);
        };
        XorFilter2.prototype._hashable_to_long = function(element, seed) {
          return long_1.default.fromString(xxhashjs_1.default.h64(element, seed).toString(10), 10);
        };
        XorFilter2.prototype._hash64 = function(element, seed) {
          var h = element.add(seed);
          h = h.xor(h.shiftRightUnsigned(33)).multiply(long_1.default.fromString("0xff51afd7ed558ccd", 16));
          h = h = h.xor(h.shiftRightUnsigned(33)).multiply(long_1.default.fromString("0xc4ceb9fe1a85ec53", 16));
          h = h.xor(h.shiftRightUnsigned(33));
          return h;
        };
        XorFilter2.prototype._reduce = function(hash, size) {
          return hash.and(long_1.default.fromString("0xffffffff", 16)).multiply(size).shiftRightUnsigned(32).toInt();
        };
        XorFilter2.prototype._getHash = function(element, seed, index) {
          var hash = this._hash64(element, seed);
          var r = hash.rotl(21 * index);
          var rn = this._reduce(r, this._blockLength);
          var sum = rn + index * this._blockLength;
          return sum;
        };
        XorFilter2.prototype._create = function(elements, arrayLength) {
          var _this = this;
          var reverseOrder = (0, utils_1.allocateArray)(this._size, long_1.default.ZERO);
          var reverseH = (0, utils_1.allocateArray)(this._size, 0);
          var reverseOrderPos;
          var _loop_1 = function() {
            this_1.seed = this_1.nextInt32();
            var t2count = (0, utils_1.allocateArray)(arrayLength, 0);
            var t2 = (0, utils_1.allocateArray)(arrayLength, long_1.default.ZERO);
            elements.map(function(k3) {
              if (k3 instanceof long_1.default) {
                return k3;
              } else {
                return _this._hashable_to_long(k3, _this.seed);
              }
            }).forEach(function(k3) {
              for (var hi3 = 0; hi3 < _this.HASHES; hi3++) {
                var h3 = _this._getHash(k3, _this.seed, hi3);
                t2[h3] = t2[h3].xor(k3);
                if (t2count[h3] > 120) {
                  throw new Error("Probably something wrong with the hash function, t2count[".concat(h3, "]=").concat(t2count[h3]));
                }
                t2count[h3]++;
              }
            });
            reverseOrderPos = 0;
            var alone = (0, utils_1.allocateArray)(this_1.HASHES, function() {
              return (0, utils_1.allocateArray)(_this._blockLength, 0);
            });
            var alonePos = (0, utils_1.allocateArray)(this_1.HASHES, 0);
            for (var nextAlone = 0; nextAlone < this_1.HASHES; nextAlone++) {
              for (var i_1 = 0; i_1 < this_1._blockLength; i_1++) {
                if (t2count[nextAlone * this_1._blockLength + i_1] === 1) {
                  alone[nextAlone][alonePos[nextAlone]++] = nextAlone * this_1._blockLength + i_1;
                }
              }
            }
            var found2 = -1;
            var i2 = 0;
            while (i2 !== -1) {
              i2 = -1;
              for (var hi2 = 0; hi2 < this_1.HASHES; hi2++) {
                if (alonePos[hi2] > 0) {
                  i2 = alone[hi2][--alonePos[hi2]];
                  found2 = hi2;
                  break;
                }
              }
              if (i2 === -1) {
                break;
              }
              if (t2count[i2] <= 0) {
                continue;
              }
              var k2 = t2[i2];
              if (t2count[i2] !== 1) {
                throw new Error("At this step, the count must not be different of 1");
              }
              --t2count[i2];
              for (var hi2 = 0; hi2 < this_1.HASHES; hi2++) {
                if (hi2 !== found2) {
                  var h2 = this_1._getHash(k2, this_1.seed, hi2);
                  var newCount = --t2count[h2];
                  if (newCount === 1) {
                    alone[hi2][alonePos[hi2]++] = h2;
                  }
                  t2[h2] = t2[h2].xor(k2);
                }
              }
              reverseOrder[reverseOrderPos] = k2;
              reverseH[reverseOrderPos] = found2;
              reverseOrderPos++;
            }
          };
          var this_1 = this;
          do {
            _loop_1();
          } while (reverseOrderPos !== this._size);
          for (var i = reverseOrderPos - 1; i >= 0; i--) {
            var k = reverseOrder[i];
            var found = reverseH[i];
            var change = -1;
            var hash = this._hash64(k, this.seed);
            var xor = this._fingerprint(hash).toInt();
            for (var hi = 0; hi < this.HASHES; hi++) {
              var h = this._getHash(k, this.seed, hi);
              if (found === hi) {
                change = h;
              } else {
                xor ^= this._readBuffer(this._filter[h]);
              }
            }
            var buf = Buffer.from((0, utils_1.allocateArray)(4, 0));
            buf.writeInt32LE(xor);
            this._filter[change] = buf.slice(0, this._bits / 8);
          }
        };
        var XorFilter_1;
        __decorate([
          (0, exportable_1.Field)(function(d) {
            return d.map(base64_arraybuffer_1.encode);
          }, function(d) {
            return d.map(function(e) {
              return Buffer.from((0, base64_arraybuffer_1.decode)(e));
            });
          }),
          __metadata("design:type", Array)
        ], XorFilter2.prototype, "_filter", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Object)
        ], XorFilter2.prototype, "_bits", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], XorFilter2.prototype, "_size", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], XorFilter2.prototype, "_blockLength", void 0);
        XorFilter2 = XorFilter_1 = __decorate([
          (0, exportable_1.AutoExportable)("XorFilter", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_size")),
          __param(1, (0, exportable_1.Parameter)("_bits")),
          __metadata("design:paramtypes", [Number, Number])
        ], XorFilter2);
        return XorFilter2;
      })(base_filter_1.default)
    );
    exports.default = XorFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/counting-bloom-filter.js
var require_counting_bloom_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/counting-bloom-filter.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var formulas_1 = require_formulas();
    var utils_1 = require_utils();
    var CountingBloomFilter = (
      /** @class */
      (function(_super) {
        __extends(CountingBloomFilter2, _super);
        function CountingBloomFilter2(size, nbHashes) {
          var _this = _super.call(this) || this;
          if (nbHashes < 1) {
            throw new Error("A CountingBloomFilter must used at least one hash function, but you tried to use ".concat(nbHashes, " functions. Consider increasing it."));
          }
          _this._size = size;
          _this._nbHashes = nbHashes;
          _this._filter = (0, utils_1.allocateArray)(_this._size, function() {
            return [0, 0];
          });
          _this._length = 0;
          return _this;
        }
        CountingBloomFilter_1 = CountingBloomFilter2;
        CountingBloomFilter2.create = function(capacity, errorRate) {
          var s = (0, formulas_1.optimalFilterSize)(capacity, errorRate);
          return new CountingBloomFilter_1(s, (0, formulas_1.optimalHashes)(s, capacity));
        };
        CountingBloomFilter2.from = function(items, errorRate) {
          var array = Array.from(items);
          var filter = CountingBloomFilter_1.create(array.length, errorRate);
          array.forEach(function(element) {
            return filter.add(element);
          });
          return filter;
        };
        Object.defineProperty(CountingBloomFilter2.prototype, "size", {
          /**
           * Get the optimal size of the filter
           */
          get: function() {
            return this._size;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CountingBloomFilter2.prototype, "length", {
          /**
           * Get the number of elements currently in the filter
           */
          get: function() {
            return this._length;
          },
          enumerable: false,
          configurable: true
        });
        CountingBloomFilter2.prototype.add = function(element) {
          var indexes = this._hashing.getIndexes(element, this._size, this._nbHashes, this.seed);
          for (var i = 0; i < indexes.length; i++) {
            this._filter[indexes[i]][1] += 1;
            if (this._filter[indexes[i]][1] > 0) {
              this._filter[indexes[i]][0] = 1;
            }
          }
          this._length++;
        };
        CountingBloomFilter2.prototype.remove = function(element) {
          var indexes = this._hashing.getIndexes(element, this._size, this._nbHashes, this.seed);
          var success = true;
          for (var i = 0; i < indexes.length; i++) {
            this._filter[indexes[i]][1] -= 1;
            if (this._filter[indexes[i]][1] <= 0) {
              this._filter[indexes[i]][0] = 0;
            }
          }
          this._length--;
          return success;
        };
        CountingBloomFilter2.prototype.has = function(element) {
          var indexes = this._hashing.getIndexes(element, this._size, this._nbHashes, this.seed);
          for (var i = 0; i < indexes.length; i++) {
            if (!this._filter[indexes[i]][0]) {
              return false;
            }
          }
          return true;
        };
        CountingBloomFilter2.prototype.rate = function() {
          return Math.pow(1 - Math.exp(-this._nbHashes * this._length / this._size), this._nbHashes);
        };
        CountingBloomFilter2.prototype.equals = function(other) {
          if (this._size !== other._size || this._nbHashes !== other._nbHashes || this._length !== other._length) {
            return false;
          }
          return this._filter.every(function(value, index) {
            return other._filter[index][0] === value[0] && other._filter[index][1] === value[1];
          });
        };
        var CountingBloomFilter_1;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], CountingBloomFilter2.prototype, "_size", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], CountingBloomFilter2.prototype, "_nbHashes", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Array)
        ], CountingBloomFilter2.prototype, "_filter", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], CountingBloomFilter2.prototype, "_length", void 0);
        CountingBloomFilter2 = CountingBloomFilter_1 = __decorate([
          (0, exportable_1.AutoExportable)("CountingBloomFilter", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_size")),
          __param(1, (0, exportable_1.Parameter)("_nbHashes")),
          __metadata("design:paramtypes", [Number, Number])
        ], CountingBloomFilter2);
        return CountingBloomFilter2;
      })(base_filter_1.default)
    );
    exports.default = CountingBloomFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/partitioned-bloom-filter.js
var require_partitioned_bloom_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/partitioned-bloom-filter.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    var bit_set_1 = __importDefault(require_bit_set());
    function computeOptimalNumberOfhashes(errorRate, loadFactor) {
      return Math.ceil(Math.log(errorRate) / Math.log(loadFactor));
    }
    function computeOptimalNumberOfCells(size, rate, loadFactor) {
      return Math.ceil(size * -Math.log(rate) / (Math.log(loadFactor) * Math.log(1 - loadFactor)));
    }
    function computeNumberOfItems(totalBits, loadFactor, nbHashes) {
      return Math.ceil(totalBits * (Math.log(loadFactor) * Math.log(1 - loadFactor)) / -(nbHashes * Math.log(loadFactor)));
    }
    var PartitionedBloomFilter = (
      /** @class */
      (function(_super) {
        __extends(PartitionedBloomFilter2, _super);
        function PartitionedBloomFilter2(size, nbHashes, loadFactor, capacity) {
          var _this = _super.call(this) || this;
          _this._size = size;
          _this._nbHashes = nbHashes;
          _this._loadFactor = loadFactor;
          _this._m = Math.ceil(_this._size / _this._nbHashes);
          _this._filter = (0, utils_1.allocateArray)(_this._nbHashes, function() {
            return new bit_set_1.default(_this._m);
          });
          _this._capacity = capacity !== void 0 ? capacity : computeNumberOfItems(_this._size, loadFactor, nbHashes);
          return _this;
        }
        PartitionedBloomFilter_1 = PartitionedBloomFilter2;
        PartitionedBloomFilter2.create = function(size, errorRate, loadFactor) {
          if (loadFactor === void 0) {
            loadFactor = 0.5;
          }
          var capacity = computeOptimalNumberOfCells(size, errorRate, loadFactor);
          var nbHashes = computeOptimalNumberOfhashes(errorRate, loadFactor);
          return new PartitionedBloomFilter_1(capacity, nbHashes, loadFactor, size);
        };
        PartitionedBloomFilter2.from = function(items, errorRate, loadFactor) {
          if (loadFactor === void 0) {
            loadFactor = 0.5;
          }
          var array = Array.from(items);
          var filter = PartitionedBloomFilter_1.create(array.length, errorRate, loadFactor);
          array.forEach(function(element) {
            return filter.add(element);
          });
          return filter;
        };
        Object.defineProperty(PartitionedBloomFilter2.prototype, "capacity", {
          /**
           * Get the filter capacity, i.e. the maximum number of elements it will contains
           */
          get: function() {
            return this._capacity;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(PartitionedBloomFilter2.prototype, "size", {
          /**
           * Get the size of the filter
           */
          get: function() {
            return this._size;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(PartitionedBloomFilter2.prototype, "loadFactor", {
          /**
           * Get the filter's load factor
           */
          get: function() {
            return this._loadFactor;
          },
          enumerable: false,
          configurable: true
        });
        PartitionedBloomFilter2.prototype.add = function(element) {
          var indexes = this._hashing.getIndexes(element, this._m, this._nbHashes, this.seed);
          for (var i = 0; i < this._nbHashes; i++) {
            this._filter[i].add(indexes[i]);
          }
        };
        PartitionedBloomFilter2.prototype.has = function(element) {
          var indexes = this._hashing.getIndexes(element, this._m, this._nbHashes, this.seed);
          for (var i = 0; i < this._nbHashes; i++) {
            if (!this._filter[i].has(indexes[i])) {
              return false;
            }
          }
          return true;
        };
        PartitionedBloomFilter2.prototype.rate = function() {
          var p = this._currentload();
          return Math.pow(p, this._nbHashes);
        };
        PartitionedBloomFilter2.prototype.equals = function(other) {
          if (this._size !== other._size || this._nbHashes !== other._nbHashes || this._loadFactor !== other._loadFactor) {
            return false;
          }
          return this._filter.every(function(array, outerIndex) {
            return other._filter[outerIndex].equals(array);
          });
        };
        PartitionedBloomFilter2.prototype._currentload = function() {
          var values = this._filter.map(function(bucket) {
            return bucket.bitCount();
          });
          var used = values.reduce(function(a, b) {
            return a + b;
          }, 0);
          return used / this._size;
        };
        var PartitionedBloomFilter_1;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], PartitionedBloomFilter2.prototype, "_size", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], PartitionedBloomFilter2.prototype, "_nbHashes", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], PartitionedBloomFilter2.prototype, "_loadFactor", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], PartitionedBloomFilter2.prototype, "_m", void 0);
        __decorate([
          (0, exportable_1.Field)(function(sets) {
            return sets.map(function(s) {
              return s.export();
            });
          }, function(array) {
            return array.map(function(data) {
              if (Array.isArray(data)) {
                var bs_1 = new bit_set_1.default(data.length);
                data.forEach(function(val, index) {
                  if (val !== 0) {
                    bs_1.add(index);
                  }
                });
                return bs_1;
              } else {
                return bit_set_1.default.import(data);
              }
            });
          }),
          __metadata("design:type", Array)
        ], PartitionedBloomFilter2.prototype, "_filter", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], PartitionedBloomFilter2.prototype, "_capacity", void 0);
        PartitionedBloomFilter2 = PartitionedBloomFilter_1 = __decorate([
          (0, exportable_1.AutoExportable)("PartitionedBloomFilter", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_size")),
          __param(1, (0, exportable_1.Parameter)("_nbHashes")),
          __param(2, (0, exportable_1.Parameter)("_loadFactor")),
          __param(3, (0, exportable_1.Parameter)("_capacity")),
          __metadata("design:paramtypes", [Number, Number, Number, Number])
        ], PartitionedBloomFilter2);
        return PartitionedBloomFilter2;
      })(base_filter_1.default)
    );
    exports.default = PartitionedBloomFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/count-min-sketch.js
var require_count_min_sketch = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/count-min-sketch.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __values = exports && exports.__values || function(o) {
      var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
      if (m) return m.call(o);
      if (o && typeof o.length === "number") return {
        next: function() {
          if (o && i >= o.length) o = void 0;
          return { value: o && o[i++], done: !o };
        }
      };
      throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    var CountMinSketch = (
      /** @class */
      (function(_super) {
        __extends(CountMinSketch2, _super);
        function CountMinSketch2(columns, rows) {
          var _this = _super.call(this) || this;
          _this._columns = columns;
          _this._rows = rows;
          _this._matrix = (0, utils_1.allocateArray)(_this._rows, function() {
            return (0, utils_1.allocateArray)(_this._columns, 0);
          });
          _this._allSums = 0;
          return _this;
        }
        CountMinSketch_1 = CountMinSketch2;
        CountMinSketch2.create = function(errorRate, accuracy) {
          if (accuracy === void 0) {
            accuracy = 0.999;
          }
          var columns = Math.ceil(Math.E / errorRate);
          var rows = Math.ceil(Math.log(1 / accuracy));
          return new CountMinSketch_1(columns, rows);
        };
        CountMinSketch2.from = function(items, errorRate, accuracy) {
          var e_1, _a;
          if (accuracy === void 0) {
            accuracy = 0.999;
          }
          var filter = CountMinSketch_1.create(errorRate, accuracy);
          try {
            for (var items_1 = __values(items), items_1_1 = items_1.next(); !items_1_1.done; items_1_1 = items_1.next()) {
              var item = items_1_1.value;
              filter.update(item);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (items_1_1 && !items_1_1.done && (_a = items_1.return)) _a.call(items_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
          return filter;
        };
        Object.defineProperty(CountMinSketch2.prototype, "columns", {
          /**
           * Return the number of columns in the sketch
           */
          get: function() {
            return this._columns;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CountMinSketch2.prototype, "rows", {
          /**
           * Return the number of rows in the sketch
           */
          get: function() {
            return this._rows;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CountMinSketch2.prototype, "sum", {
          /**
           * Get the sum of all counts in the sketch
           */
          get: function() {
            return this._allSums;
          },
          enumerable: false,
          configurable: true
        });
        CountMinSketch2.prototype.update = function(element, count) {
          if (count === void 0) {
            count = 1;
          }
          this._allSums += count;
          var indexes = this._hashing.getIndexes(element, this._columns, this._rows, this.seed);
          for (var i = 0; i < this._rows; i++) {
            this._matrix[i][indexes[i]] += count;
          }
        };
        CountMinSketch2.prototype.count = function(element) {
          var min = Infinity;
          var indexes = this._hashing.getIndexes(element, this._columns, this._rows, this.seed);
          for (var i = 0; i < this._rows; i++) {
            var v = this._matrix[i][indexes[i]];
            min = Math.min(v, min);
          }
          return min;
        };
        CountMinSketch2.prototype.equals = function(other) {
          if (this._columns !== other._columns || this._rows !== other._rows) {
            return false;
          }
          for (var i = 0; i < this._rows; i++) {
            for (var j = 0; j < this._columns; j++) {
              if (this._matrix[i][j] !== other._matrix[i][j]) {
                return false;
              }
            }
          }
          return true;
        };
        CountMinSketch2.prototype.merge = function(sketch) {
          if (this._columns !== sketch._columns) {
            throw new Error("Cannot merge two sketches with different number of columns");
          }
          if (this._rows !== sketch._rows) {
            throw new Error("Cannot merge two sketches with different number of rows");
          }
          for (var i = 0; i < this._rows; i++) {
            for (var j = 0; j < this._columns; j++) {
              this._matrix[i][j] += sketch._matrix[i][j];
            }
          }
        };
        CountMinSketch2.prototype.clone = function() {
          var sketch = new CountMinSketch_1(this._columns, this._rows);
          sketch.merge(this);
          sketch.seed = this.seed;
          return sketch;
        };
        var CountMinSketch_1;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], CountMinSketch2.prototype, "_columns", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], CountMinSketch2.prototype, "_rows", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Array)
        ], CountMinSketch2.prototype, "_matrix", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], CountMinSketch2.prototype, "_allSums", void 0);
        CountMinSketch2 = CountMinSketch_1 = __decorate([
          (0, exportable_1.AutoExportable)("CountMinSketch", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_columns")),
          __param(1, (0, exportable_1.Parameter)("_rows")),
          __metadata("design:paramtypes", [Number, Number])
        ], CountMinSketch2);
        return CountMinSketch2;
      })(base_filter_1.default)
    );
    exports.default = CountMinSketch;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/hyperloglog.js
var require_hyperloglog = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/hyperloglog.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var xxhashjs_1 = __importDefault(require_lib());
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    var TWO_POW_32 = Math.pow(2, 32);
    function computeAlpha(m) {
      if (m < 16) {
        return 1;
      } else if (m < 32) {
        return 0.673;
      } else if (m < 64) {
        return 0.697;
      } else if (m < 128) {
        return 0.709;
      } else {
        return 0.7213 / (1 + 1.079 / m);
      }
    }
    var HyperLogLog = (
      /** @class */
      (function(_super) {
        __extends(HyperLogLog2, _super);
        function HyperLogLog2(nbRegisters) {
          var _this = _super.call(this) || this;
          if ((nbRegisters & nbRegisters - 1) !== 0) {
            throw new Error("The number of registers should be a power of 2");
          }
          _this._nbRegisters = nbRegisters;
          _this._nbBytesPerHash = Math.ceil(Math.log2(nbRegisters));
          _this._correctionBias = computeAlpha(nbRegisters);
          _this._registers = (0, utils_1.allocateArray)(_this._nbRegisters, 0);
          return _this;
        }
        HyperLogLog_1 = HyperLogLog2;
        Object.defineProperty(HyperLogLog2.prototype, "nbRegisters", {
          /**
           * Get the number of registers used by the HyperLogLog
           */
          get: function() {
            return this._nbRegisters;
          },
          enumerable: false,
          configurable: true
        });
        HyperLogLog2.prototype.update = function(element) {
          var hashedValue = xxhashjs_1.default.h64(element, this.seed).toString(2).padStart(64, "0");
          var k = 64 - this._nbBytesPerHash;
          var registerIndex = parseInt(hashedValue.slice(k), 2);
          var second = hashedValue.slice(0, k);
          var leftmost_pos = k - 1;
          var found = false;
          var i = 0;
          while (!found && i < second.length) {
            if (second[i] === "1") {
              found = true;
              leftmost_pos = i;
            } else {
              i++;
            }
          }
          this._registers[registerIndex] = Math.max(this._registers[registerIndex], leftmost_pos);
        };
        HyperLogLog2.prototype.count = function(round) {
          if (round === void 0) {
            round = false;
          }
          var Z = this._registers.reduce(function(acc, value) {
            return acc + Math.pow(2, -value);
          }, 0);
          var raw_estimation = this._correctionBias * this._nbRegisters * this._nbRegisters * 2 / Z;
          var corrected_estimation;
          if (raw_estimation <= 5 / 2 * this._nbRegisters) {
            var V = this._registers.filter(function(value) {
              return value === 0;
            }).length;
            if (V > 0) {
              corrected_estimation = this._nbRegisters * Math.log(this._nbRegisters / V);
            } else {
              corrected_estimation = raw_estimation;
            }
          } else if (raw_estimation <= TWO_POW_32 / 30) {
            corrected_estimation = raw_estimation;
          } else {
            corrected_estimation = -TWO_POW_32 * Math.log(1 - raw_estimation / TWO_POW_32);
          }
          if (round) {
            return Math.round(corrected_estimation);
          }
          return corrected_estimation;
        };
        HyperLogLog2.prototype.accuracy = function() {
          return 1.04 / Math.sqrt(this._nbRegisters);
        };
        HyperLogLog2.prototype.merge = function(other) {
          if (this.nbRegisters !== other.nbRegisters) {
            throw new Error("Two HyperLogLog must have the same number of registers to be merged. Tried to merge two HyperLogLog with m = ".concat(this.nbRegisters, " and m = ").concat(other.nbRegisters));
          }
          var newSketch = new HyperLogLog_1(this.nbRegisters);
          for (var i = 0; i < this.nbRegisters; i++) {
            newSketch._registers[i] = Math.max(this._registers[i], other._registers[i]);
          }
          return newSketch;
        };
        HyperLogLog2.prototype.equals = function(other) {
          if (this.nbRegisters !== other.nbRegisters) {
            return false;
          }
          for (var i = 0; i < this.nbRegisters - 1; i++) {
            if (this._registers[i] !== other._registers[i]) {
              return false;
            }
          }
          return true;
        };
        var HyperLogLog_1;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], HyperLogLog2.prototype, "_nbRegisters", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], HyperLogLog2.prototype, "_nbBytesPerHash", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], HyperLogLog2.prototype, "_correctionBias", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Array)
        ], HyperLogLog2.prototype, "_registers", void 0);
        HyperLogLog2 = HyperLogLog_1 = __decorate([
          (0, exportable_1.AutoExportable)("HyperLogLog", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_nbRegisters")),
          __metadata("design:paramtypes", [Number])
        ], HyperLogLog2);
        return HyperLogLog2;
      })(base_filter_1.default)
    );
    exports.default = HyperLogLog;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheClear.js
var require_listCacheClear = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheClear.js"(exports, module) {
    function listCacheClear() {
      this.__data__ = [];
      this.size = 0;
    }
    module.exports = listCacheClear;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/eq.js
var require_eq = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/eq.js"(exports, module) {
    function eq(value, other) {
      return value === other || value !== value && other !== other;
    }
    module.exports = eq;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_assocIndexOf.js
var require_assocIndexOf = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_assocIndexOf.js"(exports, module) {
    var eq = require_eq();
    function assocIndexOf(array, key) {
      var length = array.length;
      while (length--) {
        if (eq(array[length][0], key)) {
          return length;
        }
      }
      return -1;
    }
    module.exports = assocIndexOf;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheDelete.js
var require_listCacheDelete = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheDelete.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    var arrayProto = Array.prototype;
    var splice = arrayProto.splice;
    function listCacheDelete(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        return false;
      }
      var lastIndex = data.length - 1;
      if (index == lastIndex) {
        data.pop();
      } else {
        splice.call(data, index, 1);
      }
      --this.size;
      return true;
    }
    module.exports = listCacheDelete;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheGet.js
var require_listCacheGet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheGet.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheGet(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      return index < 0 ? void 0 : data[index][1];
    }
    module.exports = listCacheGet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheHas.js
var require_listCacheHas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheHas.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheHas(key) {
      return assocIndexOf(this.__data__, key) > -1;
    }
    module.exports = listCacheHas;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheSet.js
var require_listCacheSet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_listCacheSet.js"(exports, module) {
    var assocIndexOf = require_assocIndexOf();
    function listCacheSet(key, value) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        ++this.size;
        data.push([key, value]);
      } else {
        data[index][1] = value;
      }
      return this;
    }
    module.exports = listCacheSet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_ListCache.js
var require_ListCache = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_ListCache.js"(exports, module) {
    var listCacheClear = require_listCacheClear();
    var listCacheDelete = require_listCacheDelete();
    var listCacheGet = require_listCacheGet();
    var listCacheHas = require_listCacheHas();
    var listCacheSet = require_listCacheSet();
    function ListCache(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    ListCache.prototype.clear = listCacheClear;
    ListCache.prototype["delete"] = listCacheDelete;
    ListCache.prototype.get = listCacheGet;
    ListCache.prototype.has = listCacheHas;
    ListCache.prototype.set = listCacheSet;
    module.exports = ListCache;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackClear.js
var require_stackClear = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackClear.js"(exports, module) {
    var ListCache = require_ListCache();
    function stackClear() {
      this.__data__ = new ListCache();
      this.size = 0;
    }
    module.exports = stackClear;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackDelete.js
var require_stackDelete = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackDelete.js"(exports, module) {
    function stackDelete(key) {
      var data = this.__data__, result = data["delete"](key);
      this.size = data.size;
      return result;
    }
    module.exports = stackDelete;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackGet.js
var require_stackGet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackGet.js"(exports, module) {
    function stackGet(key) {
      return this.__data__.get(key);
    }
    module.exports = stackGet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackHas.js
var require_stackHas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackHas.js"(exports, module) {
    function stackHas(key) {
      return this.__data__.has(key);
    }
    module.exports = stackHas;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_freeGlobal.js
var require_freeGlobal = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_freeGlobal.js"(exports, module) {
    var freeGlobal = typeof global == "object" && global && global.Object === Object && global;
    module.exports = freeGlobal;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_root.js
var require_root = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_root.js"(exports, module) {
    var freeGlobal = require_freeGlobal();
    var freeSelf = typeof self == "object" && self && self.Object === Object && self;
    var root = freeGlobal || freeSelf || Function("return this")();
    module.exports = root;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Symbol.js
var require_Symbol = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Symbol.js"(exports, module) {
    var root = require_root();
    var Symbol2 = root.Symbol;
    module.exports = Symbol2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getRawTag.js
var require_getRawTag = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getRawTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var nativeObjectToString = objectProto.toString;
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    function getRawTag(value) {
      var isOwn = hasOwnProperty.call(value, symToStringTag), tag = value[symToStringTag];
      try {
        value[symToStringTag] = void 0;
        var unmasked = true;
      } catch (e) {
      }
      var result = nativeObjectToString.call(value);
      if (unmasked) {
        if (isOwn) {
          value[symToStringTag] = tag;
        } else {
          delete value[symToStringTag];
        }
      }
      return result;
    }
    module.exports = getRawTag;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_objectToString.js
var require_objectToString = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_objectToString.js"(exports, module) {
    var objectProto = Object.prototype;
    var nativeObjectToString = objectProto.toString;
    function objectToString(value) {
      return nativeObjectToString.call(value);
    }
    module.exports = objectToString;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseGetTag.js
var require_baseGetTag = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseGetTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var getRawTag = require_getRawTag();
    var objectToString = require_objectToString();
    var nullTag = "[object Null]";
    var undefinedTag = "[object Undefined]";
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    function baseGetTag(value) {
      if (value == null) {
        return value === void 0 ? undefinedTag : nullTag;
      }
      return symToStringTag && symToStringTag in Object(value) ? getRawTag(value) : objectToString(value);
    }
    module.exports = baseGetTag;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isObject.js
var require_isObject = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isObject.js"(exports, module) {
    function isObject(value) {
      var type = typeof value;
      return value != null && (type == "object" || type == "function");
    }
    module.exports = isObject;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isFunction.js
var require_isFunction = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isFunction.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObject = require_isObject();
    var asyncTag = "[object AsyncFunction]";
    var funcTag = "[object Function]";
    var genTag = "[object GeneratorFunction]";
    var proxyTag = "[object Proxy]";
    function isFunction(value) {
      if (!isObject(value)) {
        return false;
      }
      var tag = baseGetTag(value);
      return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
    }
    module.exports = isFunction;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_coreJsData.js
var require_coreJsData = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_coreJsData.js"(exports, module) {
    var root = require_root();
    var coreJsData = root["__core-js_shared__"];
    module.exports = coreJsData;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isMasked.js
var require_isMasked = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isMasked.js"(exports, module) {
    var coreJsData = require_coreJsData();
    var maskSrcKey = (function() {
      var uid = /[^.]+$/.exec(coreJsData && coreJsData.keys && coreJsData.keys.IE_PROTO || "");
      return uid ? "Symbol(src)_1." + uid : "";
    })();
    function isMasked(func) {
      return !!maskSrcKey && maskSrcKey in func;
    }
    module.exports = isMasked;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_toSource.js
var require_toSource = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_toSource.js"(exports, module) {
    var funcProto = Function.prototype;
    var funcToString = funcProto.toString;
    function toSource(func) {
      if (func != null) {
        try {
          return funcToString.call(func);
        } catch (e) {
        }
        try {
          return func + "";
        } catch (e) {
        }
      }
      return "";
    }
    module.exports = toSource;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsNative.js
var require_baseIsNative = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsNative.js"(exports, module) {
    var isFunction = require_isFunction();
    var isMasked = require_isMasked();
    var isObject = require_isObject();
    var toSource = require_toSource();
    var reRegExpChar = /[\\^$.*+?()[\]{}|]/g;
    var reIsHostCtor = /^\[object .+?Constructor\]$/;
    var funcProto = Function.prototype;
    var objectProto = Object.prototype;
    var funcToString = funcProto.toString;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var reIsNative = RegExp(
      "^" + funcToString.call(hasOwnProperty).replace(reRegExpChar, "\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, "$1.*?") + "$"
    );
    function baseIsNative(value) {
      if (!isObject(value) || isMasked(value)) {
        return false;
      }
      var pattern = isFunction(value) ? reIsNative : reIsHostCtor;
      return pattern.test(toSource(value));
    }
    module.exports = baseIsNative;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getValue.js
var require_getValue = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getValue.js"(exports, module) {
    function getValue(object, key) {
      return object == null ? void 0 : object[key];
    }
    module.exports = getValue;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getNative.js
var require_getNative = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getNative.js"(exports, module) {
    var baseIsNative = require_baseIsNative();
    var getValue = require_getValue();
    function getNative(object, key) {
      var value = getValue(object, key);
      return baseIsNative(value) ? value : void 0;
    }
    module.exports = getNative;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Map.js
var require_Map = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Map.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var Map2 = getNative(root, "Map");
    module.exports = Map2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_nativeCreate.js
var require_nativeCreate = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_nativeCreate.js"(exports, module) {
    var getNative = require_getNative();
    var nativeCreate = getNative(Object, "create");
    module.exports = nativeCreate;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashClear.js
var require_hashClear = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashClear.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    function hashClear() {
      this.__data__ = nativeCreate ? nativeCreate(null) : {};
      this.size = 0;
    }
    module.exports = hashClear;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashDelete.js
var require_hashDelete = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashDelete.js"(exports, module) {
    function hashDelete(key) {
      var result = this.has(key) && delete this.__data__[key];
      this.size -= result ? 1 : 0;
      return result;
    }
    module.exports = hashDelete;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashGet.js
var require_hashGet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashGet.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function hashGet(key) {
      var data = this.__data__;
      if (nativeCreate) {
        var result = data[key];
        return result === HASH_UNDEFINED ? void 0 : result;
      }
      return hasOwnProperty.call(data, key) ? data[key] : void 0;
    }
    module.exports = hashGet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashHas.js
var require_hashHas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashHas.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function hashHas(key) {
      var data = this.__data__;
      return nativeCreate ? data[key] !== void 0 : hasOwnProperty.call(data, key);
    }
    module.exports = hashHas;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashSet.js
var require_hashSet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hashSet.js"(exports, module) {
    var nativeCreate = require_nativeCreate();
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    function hashSet(key, value) {
      var data = this.__data__;
      this.size += this.has(key) ? 0 : 1;
      data[key] = nativeCreate && value === void 0 ? HASH_UNDEFINED : value;
      return this;
    }
    module.exports = hashSet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Hash.js
var require_Hash = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Hash.js"(exports, module) {
    var hashClear = require_hashClear();
    var hashDelete = require_hashDelete();
    var hashGet = require_hashGet();
    var hashHas = require_hashHas();
    var hashSet = require_hashSet();
    function Hash(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    Hash.prototype.clear = hashClear;
    Hash.prototype["delete"] = hashDelete;
    Hash.prototype.get = hashGet;
    Hash.prototype.has = hashHas;
    Hash.prototype.set = hashSet;
    module.exports = Hash;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheClear.js
var require_mapCacheClear = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheClear.js"(exports, module) {
    var Hash = require_Hash();
    var ListCache = require_ListCache();
    var Map2 = require_Map();
    function mapCacheClear() {
      this.size = 0;
      this.__data__ = {
        "hash": new Hash(),
        "map": new (Map2 || ListCache)(),
        "string": new Hash()
      };
    }
    module.exports = mapCacheClear;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isKeyable.js
var require_isKeyable = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isKeyable.js"(exports, module) {
    function isKeyable(value) {
      var type = typeof value;
      return type == "string" || type == "number" || type == "symbol" || type == "boolean" ? value !== "__proto__" : value === null;
    }
    module.exports = isKeyable;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getMapData.js
var require_getMapData = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getMapData.js"(exports, module) {
    var isKeyable = require_isKeyable();
    function getMapData(map, key) {
      var data = map.__data__;
      return isKeyable(key) ? data[typeof key == "string" ? "string" : "hash"] : data.map;
    }
    module.exports = getMapData;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheDelete.js
var require_mapCacheDelete = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheDelete.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheDelete(key) {
      var result = getMapData(this, key)["delete"](key);
      this.size -= result ? 1 : 0;
      return result;
    }
    module.exports = mapCacheDelete;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheGet.js
var require_mapCacheGet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheGet.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheGet(key) {
      return getMapData(this, key).get(key);
    }
    module.exports = mapCacheGet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheHas.js
var require_mapCacheHas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheHas.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheHas(key) {
      return getMapData(this, key).has(key);
    }
    module.exports = mapCacheHas;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheSet.js
var require_mapCacheSet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapCacheSet.js"(exports, module) {
    var getMapData = require_getMapData();
    function mapCacheSet(key, value) {
      var data = getMapData(this, key), size = data.size;
      data.set(key, value);
      this.size += data.size == size ? 0 : 1;
      return this;
    }
    module.exports = mapCacheSet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_MapCache.js
var require_MapCache = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_MapCache.js"(exports, module) {
    var mapCacheClear = require_mapCacheClear();
    var mapCacheDelete = require_mapCacheDelete();
    var mapCacheGet = require_mapCacheGet();
    var mapCacheHas = require_mapCacheHas();
    var mapCacheSet = require_mapCacheSet();
    function MapCache(entries) {
      var index = -1, length = entries == null ? 0 : entries.length;
      this.clear();
      while (++index < length) {
        var entry = entries[index];
        this.set(entry[0], entry[1]);
      }
    }
    MapCache.prototype.clear = mapCacheClear;
    MapCache.prototype["delete"] = mapCacheDelete;
    MapCache.prototype.get = mapCacheGet;
    MapCache.prototype.has = mapCacheHas;
    MapCache.prototype.set = mapCacheSet;
    module.exports = MapCache;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackSet.js
var require_stackSet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stackSet.js"(exports, module) {
    var ListCache = require_ListCache();
    var Map2 = require_Map();
    var MapCache = require_MapCache();
    var LARGE_ARRAY_SIZE = 200;
    function stackSet(key, value) {
      var data = this.__data__;
      if (data instanceof ListCache) {
        var pairs = data.__data__;
        if (!Map2 || pairs.length < LARGE_ARRAY_SIZE - 1) {
          pairs.push([key, value]);
          this.size = ++data.size;
          return this;
        }
        data = this.__data__ = new MapCache(pairs);
      }
      data.set(key, value);
      this.size = data.size;
      return this;
    }
    module.exports = stackSet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Stack.js
var require_Stack = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Stack.js"(exports, module) {
    var ListCache = require_ListCache();
    var stackClear = require_stackClear();
    var stackDelete = require_stackDelete();
    var stackGet = require_stackGet();
    var stackHas = require_stackHas();
    var stackSet = require_stackSet();
    function Stack(entries) {
      var data = this.__data__ = new ListCache(entries);
      this.size = data.size;
    }
    Stack.prototype.clear = stackClear;
    Stack.prototype["delete"] = stackDelete;
    Stack.prototype.get = stackGet;
    Stack.prototype.has = stackHas;
    Stack.prototype.set = stackSet;
    module.exports = Stack;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_setCacheAdd.js
var require_setCacheAdd = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_setCacheAdd.js"(exports, module) {
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    function setCacheAdd(value) {
      this.__data__.set(value, HASH_UNDEFINED);
      return this;
    }
    module.exports = setCacheAdd;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_setCacheHas.js
var require_setCacheHas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_setCacheHas.js"(exports, module) {
    function setCacheHas(value) {
      return this.__data__.has(value);
    }
    module.exports = setCacheHas;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_SetCache.js
var require_SetCache = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_SetCache.js"(exports, module) {
    var MapCache = require_MapCache();
    var setCacheAdd = require_setCacheAdd();
    var setCacheHas = require_setCacheHas();
    function SetCache(values) {
      var index = -1, length = values == null ? 0 : values.length;
      this.__data__ = new MapCache();
      while (++index < length) {
        this.add(values[index]);
      }
    }
    SetCache.prototype.add = SetCache.prototype.push = setCacheAdd;
    SetCache.prototype.has = setCacheHas;
    module.exports = SetCache;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arraySome.js
var require_arraySome = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arraySome.js"(exports, module) {
    function arraySome(array, predicate) {
      var index = -1, length = array == null ? 0 : array.length;
      while (++index < length) {
        if (predicate(array[index], index, array)) {
          return true;
        }
      }
      return false;
    }
    module.exports = arraySome;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_cacheHas.js
var require_cacheHas = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_cacheHas.js"(exports, module) {
    function cacheHas(cache, key) {
      return cache.has(key);
    }
    module.exports = cacheHas;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_equalArrays.js
var require_equalArrays = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_equalArrays.js"(exports, module) {
    var SetCache = require_SetCache();
    var arraySome = require_arraySome();
    var cacheHas = require_cacheHas();
    var COMPARE_PARTIAL_FLAG = 1;
    var COMPARE_UNORDERED_FLAG = 2;
    function equalArrays(array, other, bitmask, customizer, equalFunc, stack) {
      var isPartial = bitmask & COMPARE_PARTIAL_FLAG, arrLength = array.length, othLength = other.length;
      if (arrLength != othLength && !(isPartial && othLength > arrLength)) {
        return false;
      }
      var arrStacked = stack.get(array);
      var othStacked = stack.get(other);
      if (arrStacked && othStacked) {
        return arrStacked == other && othStacked == array;
      }
      var index = -1, result = true, seen = bitmask & COMPARE_UNORDERED_FLAG ? new SetCache() : void 0;
      stack.set(array, other);
      stack.set(other, array);
      while (++index < arrLength) {
        var arrValue = array[index], othValue = other[index];
        if (customizer) {
          var compared = isPartial ? customizer(othValue, arrValue, index, other, array, stack) : customizer(arrValue, othValue, index, array, other, stack);
        }
        if (compared !== void 0) {
          if (compared) {
            continue;
          }
          result = false;
          break;
        }
        if (seen) {
          if (!arraySome(other, function(othValue2, othIndex) {
            if (!cacheHas(seen, othIndex) && (arrValue === othValue2 || equalFunc(arrValue, othValue2, bitmask, customizer, stack))) {
              return seen.push(othIndex);
            }
          })) {
            result = false;
            break;
          }
        } else if (!(arrValue === othValue || equalFunc(arrValue, othValue, bitmask, customizer, stack))) {
          result = false;
          break;
        }
      }
      stack["delete"](array);
      stack["delete"](other);
      return result;
    }
    module.exports = equalArrays;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Uint8Array.js
var require_Uint8Array = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Uint8Array.js"(exports, module) {
    var root = require_root();
    var Uint8Array2 = root.Uint8Array;
    module.exports = Uint8Array2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapToArray.js
var require_mapToArray = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_mapToArray.js"(exports, module) {
    function mapToArray(map) {
      var index = -1, result = Array(map.size);
      map.forEach(function(value, key) {
        result[++index] = [key, value];
      });
      return result;
    }
    module.exports = mapToArray;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_setToArray.js
var require_setToArray = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_setToArray.js"(exports, module) {
    function setToArray(set) {
      var index = -1, result = Array(set.size);
      set.forEach(function(value) {
        result[++index] = value;
      });
      return result;
    }
    module.exports = setToArray;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_equalByTag.js
var require_equalByTag = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_equalByTag.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var Uint8Array2 = require_Uint8Array();
    var eq = require_eq();
    var equalArrays = require_equalArrays();
    var mapToArray = require_mapToArray();
    var setToArray = require_setToArray();
    var COMPARE_PARTIAL_FLAG = 1;
    var COMPARE_UNORDERED_FLAG = 2;
    var boolTag = "[object Boolean]";
    var dateTag = "[object Date]";
    var errorTag = "[object Error]";
    var mapTag = "[object Map]";
    var numberTag = "[object Number]";
    var regexpTag = "[object RegExp]";
    var setTag = "[object Set]";
    var stringTag = "[object String]";
    var symbolTag = "[object Symbol]";
    var arrayBufferTag = "[object ArrayBuffer]";
    var dataViewTag = "[object DataView]";
    var symbolProto = Symbol2 ? Symbol2.prototype : void 0;
    var symbolValueOf = symbolProto ? symbolProto.valueOf : void 0;
    function equalByTag(object, other, tag, bitmask, customizer, equalFunc, stack) {
      switch (tag) {
        case dataViewTag:
          if (object.byteLength != other.byteLength || object.byteOffset != other.byteOffset) {
            return false;
          }
          object = object.buffer;
          other = other.buffer;
        case arrayBufferTag:
          if (object.byteLength != other.byteLength || !equalFunc(new Uint8Array2(object), new Uint8Array2(other))) {
            return false;
          }
          return true;
        case boolTag:
        case dateTag:
        case numberTag:
          return eq(+object, +other);
        case errorTag:
          return object.name == other.name && object.message == other.message;
        case regexpTag:
        case stringTag:
          return object == other + "";
        case mapTag:
          var convert = mapToArray;
        case setTag:
          var isPartial = bitmask & COMPARE_PARTIAL_FLAG;
          convert || (convert = setToArray);
          if (object.size != other.size && !isPartial) {
            return false;
          }
          var stacked = stack.get(object);
          if (stacked) {
            return stacked == other;
          }
          bitmask |= COMPARE_UNORDERED_FLAG;
          stack.set(object, other);
          var result = equalArrays(convert(object), convert(other), bitmask, customizer, equalFunc, stack);
          stack["delete"](object);
          return result;
        case symbolTag:
          if (symbolValueOf) {
            return symbolValueOf.call(object) == symbolValueOf.call(other);
          }
      }
      return false;
    }
    module.exports = equalByTag;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayPush.js
var require_arrayPush = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayPush.js"(exports, module) {
    function arrayPush(array, values) {
      var index = -1, length = values.length, offset = array.length;
      while (++index < length) {
        array[offset + index] = values[index];
      }
      return array;
    }
    module.exports = arrayPush;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isArray.js
var require_isArray = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isArray.js"(exports, module) {
    var isArray = Array.isArray;
    module.exports = isArray;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseGetAllKeys.js
var require_baseGetAllKeys = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseGetAllKeys.js"(exports, module) {
    var arrayPush = require_arrayPush();
    var isArray = require_isArray();
    function baseGetAllKeys(object, keysFunc, symbolsFunc) {
      var result = keysFunc(object);
      return isArray(object) ? result : arrayPush(result, symbolsFunc(object));
    }
    module.exports = baseGetAllKeys;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayFilter.js
var require_arrayFilter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayFilter.js"(exports, module) {
    function arrayFilter(array, predicate) {
      var index = -1, length = array == null ? 0 : array.length, resIndex = 0, result = [];
      while (++index < length) {
        var value = array[index];
        if (predicate(value, index, array)) {
          result[resIndex++] = value;
        }
      }
      return result;
    }
    module.exports = arrayFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/stubArray.js
var require_stubArray = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/stubArray.js"(exports, module) {
    function stubArray() {
      return [];
    }
    module.exports = stubArray;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getSymbols.js
var require_getSymbols = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getSymbols.js"(exports, module) {
    var arrayFilter = require_arrayFilter();
    var stubArray = require_stubArray();
    var objectProto = Object.prototype;
    var propertyIsEnumerable = objectProto.propertyIsEnumerable;
    var nativeGetSymbols = Object.getOwnPropertySymbols;
    var getSymbols = !nativeGetSymbols ? stubArray : function(object) {
      if (object == null) {
        return [];
      }
      object = Object(object);
      return arrayFilter(nativeGetSymbols(object), function(symbol) {
        return propertyIsEnumerable.call(object, symbol);
      });
    };
    module.exports = getSymbols;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseTimes.js
var require_baseTimes = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseTimes.js"(exports, module) {
    function baseTimes(n, iteratee) {
      var index = -1, result = Array(n);
      while (++index < n) {
        result[index] = iteratee(index);
      }
      return result;
    }
    module.exports = baseTimes;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isObjectLike.js
var require_isObjectLike = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isObjectLike.js"(exports, module) {
    function isObjectLike(value) {
      return value != null && typeof value == "object";
    }
    module.exports = isObjectLike;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsArguments.js
var require_baseIsArguments = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsArguments.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObjectLike = require_isObjectLike();
    var argsTag = "[object Arguments]";
    function baseIsArguments(value) {
      return isObjectLike(value) && baseGetTag(value) == argsTag;
    }
    module.exports = baseIsArguments;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isArguments.js
var require_isArguments = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isArguments.js"(exports, module) {
    var baseIsArguments = require_baseIsArguments();
    var isObjectLike = require_isObjectLike();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    var propertyIsEnumerable = objectProto.propertyIsEnumerable;
    var isArguments = baseIsArguments(/* @__PURE__ */ (function() {
      return arguments;
    })()) ? baseIsArguments : function(value) {
      return isObjectLike(value) && hasOwnProperty.call(value, "callee") && !propertyIsEnumerable.call(value, "callee");
    };
    module.exports = isArguments;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/stubFalse.js
var require_stubFalse = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/stubFalse.js"(exports, module) {
    function stubFalse() {
      return false;
    }
    module.exports = stubFalse;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isBuffer.js
var require_isBuffer = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isBuffer.js"(exports, module) {
    var root = require_root();
    var stubFalse = require_stubFalse();
    var freeExports = typeof exports == "object" && exports && !exports.nodeType && exports;
    var freeModule = freeExports && typeof module == "object" && module && !module.nodeType && module;
    var moduleExports = freeModule && freeModule.exports === freeExports;
    var Buffer2 = moduleExports ? root.Buffer : void 0;
    var nativeIsBuffer = Buffer2 ? Buffer2.isBuffer : void 0;
    var isBuffer = nativeIsBuffer || stubFalse;
    module.exports = isBuffer;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isIndex.js
var require_isIndex = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isIndex.js"(exports, module) {
    var MAX_SAFE_INTEGER = 9007199254740991;
    var reIsUint = /^(?:0|[1-9]\d*)$/;
    function isIndex(value, length) {
      var type = typeof value;
      length = length == null ? MAX_SAFE_INTEGER : length;
      return !!length && (type == "number" || type != "symbol" && reIsUint.test(value)) && (value > -1 && value % 1 == 0 && value < length);
    }
    module.exports = isIndex;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isLength.js
var require_isLength = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isLength.js"(exports, module) {
    var MAX_SAFE_INTEGER = 9007199254740991;
    function isLength(value) {
      return typeof value == "number" && value > -1 && value % 1 == 0 && value <= MAX_SAFE_INTEGER;
    }
    module.exports = isLength;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsTypedArray.js
var require_baseIsTypedArray = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsTypedArray.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isLength = require_isLength();
    var isObjectLike = require_isObjectLike();
    var argsTag = "[object Arguments]";
    var arrayTag = "[object Array]";
    var boolTag = "[object Boolean]";
    var dateTag = "[object Date]";
    var errorTag = "[object Error]";
    var funcTag = "[object Function]";
    var mapTag = "[object Map]";
    var numberTag = "[object Number]";
    var objectTag = "[object Object]";
    var regexpTag = "[object RegExp]";
    var setTag = "[object Set]";
    var stringTag = "[object String]";
    var weakMapTag = "[object WeakMap]";
    var arrayBufferTag = "[object ArrayBuffer]";
    var dataViewTag = "[object DataView]";
    var float32Tag = "[object Float32Array]";
    var float64Tag = "[object Float64Array]";
    var int8Tag = "[object Int8Array]";
    var int16Tag = "[object Int16Array]";
    var int32Tag = "[object Int32Array]";
    var uint8Tag = "[object Uint8Array]";
    var uint8ClampedTag = "[object Uint8ClampedArray]";
    var uint16Tag = "[object Uint16Array]";
    var uint32Tag = "[object Uint32Array]";
    var typedArrayTags = {};
    typedArrayTags[float32Tag] = typedArrayTags[float64Tag] = typedArrayTags[int8Tag] = typedArrayTags[int16Tag] = typedArrayTags[int32Tag] = typedArrayTags[uint8Tag] = typedArrayTags[uint8ClampedTag] = typedArrayTags[uint16Tag] = typedArrayTags[uint32Tag] = true;
    typedArrayTags[argsTag] = typedArrayTags[arrayTag] = typedArrayTags[arrayBufferTag] = typedArrayTags[boolTag] = typedArrayTags[dataViewTag] = typedArrayTags[dateTag] = typedArrayTags[errorTag] = typedArrayTags[funcTag] = typedArrayTags[mapTag] = typedArrayTags[numberTag] = typedArrayTags[objectTag] = typedArrayTags[regexpTag] = typedArrayTags[setTag] = typedArrayTags[stringTag] = typedArrayTags[weakMapTag] = false;
    function baseIsTypedArray(value) {
      return isObjectLike(value) && isLength(value.length) && !!typedArrayTags[baseGetTag(value)];
    }
    module.exports = baseIsTypedArray;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseUnary.js
var require_baseUnary = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseUnary.js"(exports, module) {
    function baseUnary(func) {
      return function(value) {
        return func(value);
      };
    }
    module.exports = baseUnary;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_nodeUtil.js
var require_nodeUtil = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_nodeUtil.js"(exports, module) {
    var freeGlobal = require_freeGlobal();
    var freeExports = typeof exports == "object" && exports && !exports.nodeType && exports;
    var freeModule = freeExports && typeof module == "object" && module && !module.nodeType && module;
    var moduleExports = freeModule && freeModule.exports === freeExports;
    var freeProcess = moduleExports && freeGlobal.process;
    var nodeUtil = (function() {
      try {
        var types = freeModule && freeModule.require && freeModule.require("util").types;
        if (types) {
          return types;
        }
        return freeProcess && freeProcess.binding && freeProcess.binding("util");
      } catch (e) {
      }
    })();
    module.exports = nodeUtil;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isTypedArray.js
var require_isTypedArray = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isTypedArray.js"(exports, module) {
    var baseIsTypedArray = require_baseIsTypedArray();
    var baseUnary = require_baseUnary();
    var nodeUtil = require_nodeUtil();
    var nodeIsTypedArray = nodeUtil && nodeUtil.isTypedArray;
    var isTypedArray = nodeIsTypedArray ? baseUnary(nodeIsTypedArray) : baseIsTypedArray;
    module.exports = isTypedArray;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayLikeKeys.js
var require_arrayLikeKeys = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayLikeKeys.js"(exports, module) {
    var baseTimes = require_baseTimes();
    var isArguments = require_isArguments();
    var isArray = require_isArray();
    var isBuffer = require_isBuffer();
    var isIndex = require_isIndex();
    var isTypedArray = require_isTypedArray();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function arrayLikeKeys(value, inherited) {
      var isArr = isArray(value), isArg = !isArr && isArguments(value), isBuff = !isArr && !isArg && isBuffer(value), isType = !isArr && !isArg && !isBuff && isTypedArray(value), skipIndexes = isArr || isArg || isBuff || isType, result = skipIndexes ? baseTimes(value.length, String) : [], length = result.length;
      for (var key in value) {
        if ((inherited || hasOwnProperty.call(value, key)) && !(skipIndexes && // Safari 9 has enumerable `arguments.length` in strict mode.
        (key == "length" || // Node.js 0.10 has enumerable non-index properties on buffers.
        isBuff && (key == "offset" || key == "parent") || // PhantomJS 2 has enumerable non-index properties on typed arrays.
        isType && (key == "buffer" || key == "byteLength" || key == "byteOffset") || // Skip index properties.
        isIndex(key, length)))) {
          result.push(key);
        }
      }
      return result;
    }
    module.exports = arrayLikeKeys;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isPrototype.js
var require_isPrototype = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isPrototype.js"(exports, module) {
    var objectProto = Object.prototype;
    function isPrototype(value) {
      var Ctor = value && value.constructor, proto = typeof Ctor == "function" && Ctor.prototype || objectProto;
      return value === proto;
    }
    module.exports = isPrototype;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_overArg.js
var require_overArg = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_overArg.js"(exports, module) {
    function overArg(func, transform) {
      return function(arg) {
        return func(transform(arg));
      };
    }
    module.exports = overArg;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_nativeKeys.js
var require_nativeKeys = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_nativeKeys.js"(exports, module) {
    var overArg = require_overArg();
    var nativeKeys = overArg(Object.keys, Object);
    module.exports = nativeKeys;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseKeys.js
var require_baseKeys = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseKeys.js"(exports, module) {
    var isPrototype = require_isPrototype();
    var nativeKeys = require_nativeKeys();
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function baseKeys(object) {
      if (!isPrototype(object)) {
        return nativeKeys(object);
      }
      var result = [];
      for (var key in Object(object)) {
        if (hasOwnProperty.call(object, key) && key != "constructor") {
          result.push(key);
        }
      }
      return result;
    }
    module.exports = baseKeys;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isArrayLike.js
var require_isArrayLike = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isArrayLike.js"(exports, module) {
    var isFunction = require_isFunction();
    var isLength = require_isLength();
    function isArrayLike(value) {
      return value != null && isLength(value.length) && !isFunction(value);
    }
    module.exports = isArrayLike;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/keys.js
var require_keys = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/keys.js"(exports, module) {
    var arrayLikeKeys = require_arrayLikeKeys();
    var baseKeys = require_baseKeys();
    var isArrayLike = require_isArrayLike();
    function keys(object) {
      return isArrayLike(object) ? arrayLikeKeys(object) : baseKeys(object);
    }
    module.exports = keys;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getAllKeys.js
var require_getAllKeys = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getAllKeys.js"(exports, module) {
    var baseGetAllKeys = require_baseGetAllKeys();
    var getSymbols = require_getSymbols();
    var keys = require_keys();
    function getAllKeys(object) {
      return baseGetAllKeys(object, keys, getSymbols);
    }
    module.exports = getAllKeys;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_equalObjects.js
var require_equalObjects = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_equalObjects.js"(exports, module) {
    var getAllKeys = require_getAllKeys();
    var COMPARE_PARTIAL_FLAG = 1;
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function equalObjects(object, other, bitmask, customizer, equalFunc, stack) {
      var isPartial = bitmask & COMPARE_PARTIAL_FLAG, objProps = getAllKeys(object), objLength = objProps.length, othProps = getAllKeys(other), othLength = othProps.length;
      if (objLength != othLength && !isPartial) {
        return false;
      }
      var index = objLength;
      while (index--) {
        var key = objProps[index];
        if (!(isPartial ? key in other : hasOwnProperty.call(other, key))) {
          return false;
        }
      }
      var objStacked = stack.get(object);
      var othStacked = stack.get(other);
      if (objStacked && othStacked) {
        return objStacked == other && othStacked == object;
      }
      var result = true;
      stack.set(object, other);
      stack.set(other, object);
      var skipCtor = isPartial;
      while (++index < objLength) {
        key = objProps[index];
        var objValue = object[key], othValue = other[key];
        if (customizer) {
          var compared = isPartial ? customizer(othValue, objValue, key, other, object, stack) : customizer(objValue, othValue, key, object, other, stack);
        }
        if (!(compared === void 0 ? objValue === othValue || equalFunc(objValue, othValue, bitmask, customizer, stack) : compared)) {
          result = false;
          break;
        }
        skipCtor || (skipCtor = key == "constructor");
      }
      if (result && !skipCtor) {
        var objCtor = object.constructor, othCtor = other.constructor;
        if (objCtor != othCtor && ("constructor" in object && "constructor" in other) && !(typeof objCtor == "function" && objCtor instanceof objCtor && typeof othCtor == "function" && othCtor instanceof othCtor)) {
          result = false;
        }
      }
      stack["delete"](object);
      stack["delete"](other);
      return result;
    }
    module.exports = equalObjects;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_DataView.js
var require_DataView = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_DataView.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var DataView = getNative(root, "DataView");
    module.exports = DataView;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Promise.js
var require_Promise = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Promise.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var Promise2 = getNative(root, "Promise");
    module.exports = Promise2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Set.js
var require_Set = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_Set.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var Set2 = getNative(root, "Set");
    module.exports = Set2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_WeakMap.js
var require_WeakMap = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_WeakMap.js"(exports, module) {
    var getNative = require_getNative();
    var root = require_root();
    var WeakMap2 = getNative(root, "WeakMap");
    module.exports = WeakMap2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getTag.js
var require_getTag = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getTag.js"(exports, module) {
    var DataView = require_DataView();
    var Map2 = require_Map();
    var Promise2 = require_Promise();
    var Set2 = require_Set();
    var WeakMap2 = require_WeakMap();
    var baseGetTag = require_baseGetTag();
    var toSource = require_toSource();
    var mapTag = "[object Map]";
    var objectTag = "[object Object]";
    var promiseTag = "[object Promise]";
    var setTag = "[object Set]";
    var weakMapTag = "[object WeakMap]";
    var dataViewTag = "[object DataView]";
    var dataViewCtorString = toSource(DataView);
    var mapCtorString = toSource(Map2);
    var promiseCtorString = toSource(Promise2);
    var setCtorString = toSource(Set2);
    var weakMapCtorString = toSource(WeakMap2);
    var getTag = baseGetTag;
    if (DataView && getTag(new DataView(new ArrayBuffer(1))) != dataViewTag || Map2 && getTag(new Map2()) != mapTag || Promise2 && getTag(Promise2.resolve()) != promiseTag || Set2 && getTag(new Set2()) != setTag || WeakMap2 && getTag(new WeakMap2()) != weakMapTag) {
      getTag = function(value) {
        var result = baseGetTag(value), Ctor = result == objectTag ? value.constructor : void 0, ctorString = Ctor ? toSource(Ctor) : "";
        if (ctorString) {
          switch (ctorString) {
            case dataViewCtorString:
              return dataViewTag;
            case mapCtorString:
              return mapTag;
            case promiseCtorString:
              return promiseTag;
            case setCtorString:
              return setTag;
            case weakMapCtorString:
              return weakMapTag;
          }
        }
        return result;
      };
    }
    module.exports = getTag;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsEqualDeep.js
var require_baseIsEqualDeep = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsEqualDeep.js"(exports, module) {
    var Stack = require_Stack();
    var equalArrays = require_equalArrays();
    var equalByTag = require_equalByTag();
    var equalObjects = require_equalObjects();
    var getTag = require_getTag();
    var isArray = require_isArray();
    var isBuffer = require_isBuffer();
    var isTypedArray = require_isTypedArray();
    var COMPARE_PARTIAL_FLAG = 1;
    var argsTag = "[object Arguments]";
    var arrayTag = "[object Array]";
    var objectTag = "[object Object]";
    var objectProto = Object.prototype;
    var hasOwnProperty = objectProto.hasOwnProperty;
    function baseIsEqualDeep(object, other, bitmask, customizer, equalFunc, stack) {
      var objIsArr = isArray(object), othIsArr = isArray(other), objTag = objIsArr ? arrayTag : getTag(object), othTag = othIsArr ? arrayTag : getTag(other);
      objTag = objTag == argsTag ? objectTag : objTag;
      othTag = othTag == argsTag ? objectTag : othTag;
      var objIsObj = objTag == objectTag, othIsObj = othTag == objectTag, isSameTag = objTag == othTag;
      if (isSameTag && isBuffer(object)) {
        if (!isBuffer(other)) {
          return false;
        }
        objIsArr = true;
        objIsObj = false;
      }
      if (isSameTag && !objIsObj) {
        stack || (stack = new Stack());
        return objIsArr || isTypedArray(object) ? equalArrays(object, other, bitmask, customizer, equalFunc, stack) : equalByTag(object, other, objTag, bitmask, customizer, equalFunc, stack);
      }
      if (!(bitmask & COMPARE_PARTIAL_FLAG)) {
        var objIsWrapped = objIsObj && hasOwnProperty.call(object, "__wrapped__"), othIsWrapped = othIsObj && hasOwnProperty.call(other, "__wrapped__");
        if (objIsWrapped || othIsWrapped) {
          var objUnwrapped = objIsWrapped ? object.value() : object, othUnwrapped = othIsWrapped ? other.value() : other;
          stack || (stack = new Stack());
          return equalFunc(objUnwrapped, othUnwrapped, bitmask, customizer, stack);
        }
      }
      if (!isSameTag) {
        return false;
      }
      stack || (stack = new Stack());
      return equalObjects(object, other, bitmask, customizer, equalFunc, stack);
    }
    module.exports = baseIsEqualDeep;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsEqual.js
var require_baseIsEqual = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsEqual.js"(exports, module) {
    var baseIsEqualDeep = require_baseIsEqualDeep();
    var isObjectLike = require_isObjectLike();
    function baseIsEqual(value, other, bitmask, customizer, stack) {
      if (value === other) {
        return true;
      }
      if (value == null || other == null || !isObjectLike(value) && !isObjectLike(other)) {
        return value !== value && other !== other;
      }
      return baseIsEqualDeep(value, other, bitmask, customizer, baseIsEqual, stack);
    }
    module.exports = baseIsEqual;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsMatch.js
var require_baseIsMatch = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsMatch.js"(exports, module) {
    var Stack = require_Stack();
    var baseIsEqual = require_baseIsEqual();
    var COMPARE_PARTIAL_FLAG = 1;
    var COMPARE_UNORDERED_FLAG = 2;
    function baseIsMatch(object, source, matchData, customizer) {
      var index = matchData.length, length = index, noCustomizer = !customizer;
      if (object == null) {
        return !length;
      }
      object = Object(object);
      while (index--) {
        var data = matchData[index];
        if (noCustomizer && data[2] ? data[1] !== object[data[0]] : !(data[0] in object)) {
          return false;
        }
      }
      while (++index < length) {
        data = matchData[index];
        var key = data[0], objValue = object[key], srcValue = data[1];
        if (noCustomizer && data[2]) {
          if (objValue === void 0 && !(key in object)) {
            return false;
          }
        } else {
          var stack = new Stack();
          if (customizer) {
            var result = customizer(objValue, srcValue, key, object, source, stack);
          }
          if (!(result === void 0 ? baseIsEqual(srcValue, objValue, COMPARE_PARTIAL_FLAG | COMPARE_UNORDERED_FLAG, customizer, stack) : result)) {
            return false;
          }
        }
      }
      return true;
    }
    module.exports = baseIsMatch;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isStrictComparable.js
var require_isStrictComparable = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isStrictComparable.js"(exports, module) {
    var isObject = require_isObject();
    function isStrictComparable(value) {
      return value === value && !isObject(value);
    }
    module.exports = isStrictComparable;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getMatchData.js
var require_getMatchData = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_getMatchData.js"(exports, module) {
    var isStrictComparable = require_isStrictComparable();
    var keys = require_keys();
    function getMatchData(object) {
      var result = keys(object), length = result.length;
      while (length--) {
        var key = result[length], value = object[key];
        result[length] = [key, value, isStrictComparable(value)];
      }
      return result;
    }
    module.exports = getMatchData;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_matchesStrictComparable.js
var require_matchesStrictComparable = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_matchesStrictComparable.js"(exports, module) {
    function matchesStrictComparable(key, srcValue) {
      return function(object) {
        if (object == null) {
          return false;
        }
        return object[key] === srcValue && (srcValue !== void 0 || key in Object(object));
      };
    }
    module.exports = matchesStrictComparable;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseMatches.js
var require_baseMatches = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseMatches.js"(exports, module) {
    var baseIsMatch = require_baseIsMatch();
    var getMatchData = require_getMatchData();
    var matchesStrictComparable = require_matchesStrictComparable();
    function baseMatches(source) {
      var matchData = getMatchData(source);
      if (matchData.length == 1 && matchData[0][2]) {
        return matchesStrictComparable(matchData[0][0], matchData[0][1]);
      }
      return function(object) {
        return object === source || baseIsMatch(object, source, matchData);
      };
    }
    module.exports = baseMatches;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isSymbol.js
var require_isSymbol = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/isSymbol.js"(exports, module) {
    var baseGetTag = require_baseGetTag();
    var isObjectLike = require_isObjectLike();
    var symbolTag = "[object Symbol]";
    function isSymbol(value) {
      return typeof value == "symbol" || isObjectLike(value) && baseGetTag(value) == symbolTag;
    }
    module.exports = isSymbol;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isKey.js
var require_isKey = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isKey.js"(exports, module) {
    var isArray = require_isArray();
    var isSymbol = require_isSymbol();
    var reIsDeepProp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
    var reIsPlainProp = /^\w*$/;
    function isKey(value, object) {
      if (isArray(value)) {
        return false;
      }
      var type = typeof value;
      if (type == "number" || type == "symbol" || type == "boolean" || value == null || isSymbol(value)) {
        return true;
      }
      return reIsPlainProp.test(value) || !reIsDeepProp.test(value) || object != null && value in Object(object);
    }
    module.exports = isKey;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/memoize.js
var require_memoize = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/memoize.js"(exports, module) {
    var MapCache = require_MapCache();
    var FUNC_ERROR_TEXT = "Expected a function";
    function memoize(func, resolver) {
      if (typeof func != "function" || resolver != null && typeof resolver != "function") {
        throw new TypeError(FUNC_ERROR_TEXT);
      }
      var memoized = function() {
        var args = arguments, key = resolver ? resolver.apply(this, args) : args[0], cache = memoized.cache;
        if (cache.has(key)) {
          return cache.get(key);
        }
        var result = func.apply(this, args);
        memoized.cache = cache.set(key, result) || cache;
        return result;
      };
      memoized.cache = new (memoize.Cache || MapCache)();
      return memoized;
    }
    memoize.Cache = MapCache;
    module.exports = memoize;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_memoizeCapped.js
var require_memoizeCapped = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_memoizeCapped.js"(exports, module) {
    var memoize = require_memoize();
    var MAX_MEMOIZE_SIZE = 500;
    function memoizeCapped(func) {
      var result = memoize(func, function(key) {
        if (cache.size === MAX_MEMOIZE_SIZE) {
          cache.clear();
        }
        return key;
      });
      var cache = result.cache;
      return result;
    }
    module.exports = memoizeCapped;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stringToPath.js
var require_stringToPath = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_stringToPath.js"(exports, module) {
    var memoizeCapped = require_memoizeCapped();
    var rePropName = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
    var reEscapeChar = /\\(\\)?/g;
    var stringToPath = memoizeCapped(function(string) {
      var result = [];
      if (string.charCodeAt(0) === 46) {
        result.push("");
      }
      string.replace(rePropName, function(match, number, quote, subString) {
        result.push(quote ? subString.replace(reEscapeChar, "$1") : number || match);
      });
      return result;
    });
    module.exports = stringToPath;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayMap.js
var require_arrayMap = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_arrayMap.js"(exports, module) {
    function arrayMap(array, iteratee) {
      var index = -1, length = array == null ? 0 : array.length, result = Array(length);
      while (++index < length) {
        result[index] = iteratee(array[index], index, array);
      }
      return result;
    }
    module.exports = arrayMap;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseToString.js
var require_baseToString = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseToString.js"(exports, module) {
    var Symbol2 = require_Symbol();
    var arrayMap = require_arrayMap();
    var isArray = require_isArray();
    var isSymbol = require_isSymbol();
    var INFINITY = 1 / 0;
    var symbolProto = Symbol2 ? Symbol2.prototype : void 0;
    var symbolToString = symbolProto ? symbolProto.toString : void 0;
    function baseToString(value) {
      if (typeof value == "string") {
        return value;
      }
      if (isArray(value)) {
        return arrayMap(value, baseToString) + "";
      }
      if (isSymbol(value)) {
        return symbolToString ? symbolToString.call(value) : "";
      }
      var result = value + "";
      return result == "0" && 1 / value == -INFINITY ? "-0" : result;
    }
    module.exports = baseToString;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toString.js
var require_toString = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toString.js"(exports, module) {
    var baseToString = require_baseToString();
    function toString(value) {
      return value == null ? "" : baseToString(value);
    }
    module.exports = toString;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_castPath.js
var require_castPath = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_castPath.js"(exports, module) {
    var isArray = require_isArray();
    var isKey = require_isKey();
    var stringToPath = require_stringToPath();
    var toString = require_toString();
    function castPath(value, object) {
      if (isArray(value)) {
        return value;
      }
      return isKey(value, object) ? [value] : stringToPath(toString(value));
    }
    module.exports = castPath;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_toKey.js
var require_toKey = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_toKey.js"(exports, module) {
    var isSymbol = require_isSymbol();
    var INFINITY = 1 / 0;
    function toKey(value) {
      if (typeof value == "string" || isSymbol(value)) {
        return value;
      }
      var result = value + "";
      return result == "0" && 1 / value == -INFINITY ? "-0" : result;
    }
    module.exports = toKey;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseGet.js
var require_baseGet = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseGet.js"(exports, module) {
    var castPath = require_castPath();
    var toKey = require_toKey();
    function baseGet(object, path) {
      path = castPath(path, object);
      var index = 0, length = path.length;
      while (object != null && index < length) {
        object = object[toKey(path[index++])];
      }
      return index && index == length ? object : void 0;
    }
    module.exports = baseGet;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/get.js
var require_get = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/get.js"(exports, module) {
    var baseGet = require_baseGet();
    function get(object, path, defaultValue) {
      var result = object == null ? void 0 : baseGet(object, path);
      return result === void 0 ? defaultValue : result;
    }
    module.exports = get;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseHasIn.js
var require_baseHasIn = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseHasIn.js"(exports, module) {
    function baseHasIn(object, key) {
      return object != null && key in Object(object);
    }
    module.exports = baseHasIn;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hasPath.js
var require_hasPath = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_hasPath.js"(exports, module) {
    var castPath = require_castPath();
    var isArguments = require_isArguments();
    var isArray = require_isArray();
    var isIndex = require_isIndex();
    var isLength = require_isLength();
    var toKey = require_toKey();
    function hasPath(object, path, hasFunc) {
      path = castPath(path, object);
      var index = -1, length = path.length, result = false;
      while (++index < length) {
        var key = toKey(path[index]);
        if (!(result = object != null && hasFunc(object, key))) {
          break;
        }
        object = object[key];
      }
      if (result || ++index != length) {
        return result;
      }
      length = object == null ? 0 : object.length;
      return !!length && isLength(length) && isIndex(key, length) && (isArray(object) || isArguments(object));
    }
    module.exports = hasPath;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/hasIn.js
var require_hasIn = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/hasIn.js"(exports, module) {
    var baseHasIn = require_baseHasIn();
    var hasPath = require_hasPath();
    function hasIn(object, path) {
      return object != null && hasPath(object, path, baseHasIn);
    }
    module.exports = hasIn;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseMatchesProperty.js
var require_baseMatchesProperty = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseMatchesProperty.js"(exports, module) {
    var baseIsEqual = require_baseIsEqual();
    var get = require_get();
    var hasIn = require_hasIn();
    var isKey = require_isKey();
    var isStrictComparable = require_isStrictComparable();
    var matchesStrictComparable = require_matchesStrictComparable();
    var toKey = require_toKey();
    var COMPARE_PARTIAL_FLAG = 1;
    var COMPARE_UNORDERED_FLAG = 2;
    function baseMatchesProperty(path, srcValue) {
      if (isKey(path) && isStrictComparable(srcValue)) {
        return matchesStrictComparable(toKey(path), srcValue);
      }
      return function(object) {
        var objValue = get(object, path);
        return objValue === void 0 && objValue === srcValue ? hasIn(object, path) : baseIsEqual(srcValue, objValue, COMPARE_PARTIAL_FLAG | COMPARE_UNORDERED_FLAG);
      };
    }
    module.exports = baseMatchesProperty;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/identity.js
var require_identity = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/identity.js"(exports, module) {
    function identity(value) {
      return value;
    }
    module.exports = identity;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseProperty.js
var require_baseProperty = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseProperty.js"(exports, module) {
    function baseProperty(key) {
      return function(object) {
        return object == null ? void 0 : object[key];
      };
    }
    module.exports = baseProperty;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_basePropertyDeep.js
var require_basePropertyDeep = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_basePropertyDeep.js"(exports, module) {
    var baseGet = require_baseGet();
    function basePropertyDeep(path) {
      return function(object) {
        return baseGet(object, path);
      };
    }
    module.exports = basePropertyDeep;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/property.js
var require_property = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/property.js"(exports, module) {
    var baseProperty = require_baseProperty();
    var basePropertyDeep = require_basePropertyDeep();
    var isKey = require_isKey();
    var toKey = require_toKey();
    function property(path) {
      return isKey(path) ? baseProperty(toKey(path)) : basePropertyDeep(path);
    }
    module.exports = property;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIteratee.js
var require_baseIteratee = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIteratee.js"(exports, module) {
    var baseMatches = require_baseMatches();
    var baseMatchesProperty = require_baseMatchesProperty();
    var identity = require_identity();
    var isArray = require_isArray();
    var property = require_property();
    function baseIteratee(value) {
      if (typeof value == "function") {
        return value;
      }
      if (value == null) {
        return identity;
      }
      if (typeof value == "object") {
        return isArray(value) ? baseMatchesProperty(value[0], value[1]) : baseMatches(value);
      }
      return property(value);
    }
    module.exports = baseIteratee;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseSortedIndexBy.js
var require_baseSortedIndexBy = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseSortedIndexBy.js"(exports, module) {
    var isSymbol = require_isSymbol();
    var MAX_ARRAY_LENGTH = 4294967295;
    var MAX_ARRAY_INDEX = MAX_ARRAY_LENGTH - 1;
    var nativeFloor = Math.floor;
    var nativeMin = Math.min;
    function baseSortedIndexBy(array, value, iteratee, retHighest) {
      var low = 0, high = array == null ? 0 : array.length;
      if (high === 0) {
        return 0;
      }
      value = iteratee(value);
      var valIsNaN = value !== value, valIsNull = value === null, valIsSymbol = isSymbol(value), valIsUndefined = value === void 0;
      while (low < high) {
        var mid = nativeFloor((low + high) / 2), computed = iteratee(array[mid]), othIsDefined = computed !== void 0, othIsNull = computed === null, othIsReflexive = computed === computed, othIsSymbol = isSymbol(computed);
        if (valIsNaN) {
          var setLow = retHighest || othIsReflexive;
        } else if (valIsUndefined) {
          setLow = othIsReflexive && (retHighest || othIsDefined);
        } else if (valIsNull) {
          setLow = othIsReflexive && othIsDefined && (retHighest || !othIsNull);
        } else if (valIsSymbol) {
          setLow = othIsReflexive && othIsDefined && !othIsNull && (retHighest || !othIsSymbol);
        } else if (othIsNull || othIsSymbol) {
          setLow = false;
        } else {
          setLow = retHighest ? computed <= value : computed < value;
        }
        if (setLow) {
          low = mid + 1;
        } else {
          high = mid;
        }
      }
      return nativeMin(high, MAX_ARRAY_INDEX);
    }
    module.exports = baseSortedIndexBy;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/sortedIndexBy.js
var require_sortedIndexBy = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/sortedIndexBy.js"(exports, module) {
    var baseIteratee = require_baseIteratee();
    var baseSortedIndexBy = require_baseSortedIndexBy();
    function sortedIndexBy(array, value, iteratee) {
      return baseSortedIndexBy(array, value, baseIteratee(iteratee, 2));
    }
    module.exports = sortedIndexBy;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/topk.js
var require_topk = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/topk.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __generator = exports && exports.__generator || function(thisArg, body) {
      var _ = { label: 0, sent: function() {
        if (t[0] & 1) throw t[1];
        return t[1];
      }, trys: [], ops: [] }, f, y, t, g;
      return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
      }), g;
      function verb(n) {
        return function(v) {
          return step([n, v]);
        };
      }
      function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
          if (y = 0, t) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return { value: op[0] ? op[1] : void 0, done: true };
      }
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var count_min_sketch_1 = __importDefault(require_count_min_sketch());
    var exportable_1 = require_exportable();
    var sortedIndexBy_1 = __importDefault(require_sortedIndexBy());
    var MinHeap = (
      /** @class */
      (function() {
        function MinHeap2() {
          this._content = [];
        }
        Object.defineProperty(MinHeap2.prototype, "length", {
          /**
           * Get the number of items in the heap
           */
          get: function() {
            return this._content.length;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(MinHeap2.prototype, "content", {
          get: function() {
            return this._content;
          },
          set: function(value) {
            this._content = value;
          },
          enumerable: false,
          configurable: true
        });
        MinHeap2.prototype.get = function(index) {
          return this._content[index];
        };
        MinHeap2.prototype.add = function(element) {
          var index = (0, sortedIndexBy_1.default)(this._content, element, function(heapElement) {
            return heapElement.frequency;
          });
          this._content.splice(index, 0, element);
        };
        MinHeap2.prototype.remove = function(index) {
          this._content.splice(index, 1);
        };
        MinHeap2.prototype.popMin = function() {
          return this._content.shift();
        };
        MinHeap2.prototype.indexOf = function(value) {
          return this._content.findIndex(function(heapElement) {
            return heapElement.value === value;
          });
        };
        MinHeap2.prototype.clear = function() {
          this._content = [];
        };
        return MinHeap2;
      })()
    );
    var TopK = (
      /** @class */
      (function(_super) {
        __extends(TopK2, _super);
        function TopK2(k, errorRate, accuracy) {
          var _this = _super.call(this) || this;
          _this._k = k;
          _this._errorRate = errorRate;
          _this._accuracy = accuracy;
          _this._sketch = count_min_sketch_1.default.create(errorRate, accuracy);
          _this._heap = new MinHeap();
          return _this;
        }
        TopK2.prototype.add = function(element, count) {
          if (count === void 0) {
            count = 1;
          }
          if (0 >= count) {
            throw "count must be > 0 (was ".concat(count, ")");
          }
          this._sketch.update(element, count);
          var frequency = this._sketch.count(element);
          if (this._heap.length < this._k || frequency >= this._heap.get(0).frequency) {
            var index = this._heap.indexOf(element);
            if (index > -1) {
              this._heap.remove(index);
            }
            this._heap.add({
              value: element,
              frequency
            });
            if (this._heap.length > this._k) {
              this._heap.popMin();
            }
          }
        };
        TopK2.prototype.clear = function() {
          this._sketch = count_min_sketch_1.default.create(this._errorRate, this._accuracy);
          this._heap.clear();
        };
        TopK2.prototype.values = function() {
          var res = [];
          for (var i = this._heap.length - 1; i >= 0; i--) {
            var elt = this._heap.get(i);
            res.push({
              value: elt.value,
              frequency: elt.frequency,
              rank: this._heap.length - i
            });
          }
          return res;
        };
        TopK2.prototype.iterator = function() {
          var heap = this._heap;
          return (function() {
            var i, elt;
            return __generator(this, function(_a) {
              switch (_a.label) {
                case 0:
                  i = heap.length - 1;
                  _a.label = 1;
                case 1:
                  if (!(i >= 0)) return [3, 4];
                  elt = heap.get(i);
                  return [4, {
                    value: elt.value,
                    frequency: elt.frequency,
                    rank: heap.length - i
                  }];
                case 2:
                  _a.sent();
                  _a.label = 3;
                case 3:
                  i--;
                  return [3, 1];
                case 4:
                  return [
                    2
                    /*return*/
                  ];
              }
            });
          })();
        };
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], TopK2.prototype, "_k", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], TopK2.prototype, "_errorRate", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], TopK2.prototype, "_accuracy", void 0);
        __decorate([
          (0, exportable_1.Field)(
            // eslint-disable-next-line @typescript-eslint/no-unsafe-return
            function(sketch) {
              return sketch.saveAsJSON();
            },
            function(json) {
              return count_min_sketch_1.default.fromJSON(json);
            }
          ),
          __metadata("design:type", count_min_sketch_1.default)
        ], TopK2.prototype, "_sketch", void 0);
        __decorate([
          (0, exportable_1.Field)(function(heap) {
            return heap.content;
          }, function(json) {
            var heap = new MinHeap();
            heap.content = json;
            return heap;
          }),
          __metadata(
            "design:type",
            MinHeap
            /**
             * Constructor
             * @param k - How many elements to store
             * @param errorRate - The error rate
             * @param accuracy  - The probability of accuracy
             */
          )
        ], TopK2.prototype, "_heap", void 0);
        TopK2 = __decorate([
          (0, exportable_1.AutoExportable)("TopK", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_k")),
          __param(1, (0, exportable_1.Parameter)("_errorRate")),
          __param(2, (0, exportable_1.Parameter)("_accuracy")),
          __metadata("design:paramtypes", [Number, Number, Number])
        ], TopK2);
        return TopK2;
      })(base_filter_1.default)
    );
    exports.default = TopK;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/min-hash.js
var require_min_hash = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/min-hash.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MinHash = void 0;
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    var EmptyMinHashError = (
      /** @class */
      (function(_super) {
        __extends(EmptyMinHashError2, _super);
        function EmptyMinHashError2() {
          return _super !== null && _super.apply(this, arguments) || this;
        }
        return EmptyMinHashError2;
      })(Error)
    );
    function applyHashFunction(x, fn) {
      return (fn.a * x + fn.b) % fn.c;
    }
    var MinHash2 = (
      /** @class */
      (function(_super) {
        __extends(MinHash3, _super);
        function MinHash3(nbHashes, hashFunctions2) {
          var _this = _super.call(this) || this;
          _this._nbHashes = nbHashes;
          _this._hashFunctions = hashFunctions2;
          _this._signature = (0, utils_1.allocateArray)(_this._nbHashes, Infinity);
          return _this;
        }
        Object.defineProperty(MinHash3.prototype, "nbHashes", {
          /**
           * Get the number of hash functions used by the MinHash
           */
          get: function() {
            return this._nbHashes;
          },
          enumerable: false,
          configurable: true
        });
        MinHash3.prototype.isEmpty = function() {
          return this._signature[0] === Infinity;
        };
        MinHash3.prototype.add = function(value) {
          for (var i = 0; i < this._nbHashes; i++) {
            var hash = applyHashFunction(value, this._hashFunctions[i]);
            this._signature[i] = Math.min(this._signature[i], hash);
          }
        };
        MinHash3.prototype.bulkLoad = function(values) {
          var _this = this;
          var _loop_1 = function(i2) {
            var candidateSignatures = values.map(function(value) {
              return applyHashFunction(value, _this._hashFunctions[i2]);
            });
            var min = candidateSignatures[0];
            for (var i_1 = 1; i_1 < candidateSignatures.length; i_1++) {
              if (min > candidateSignatures[i_1]) {
                min = candidateSignatures[i_1];
              }
            }
            this_1._signature[i2] = Math.min(this_1._signature[i2], min);
          };
          var this_1 = this;
          for (var i = 0; i < this._nbHashes; i++) {
            _loop_1(i);
          }
        };
        MinHash3.prototype.compareWith = function(other) {
          if (this.isEmpty() || other.isEmpty()) {
            throw new EmptyMinHashError("Cannot compute a Jaccard similairty with a MinHash that contains no values");
          }
          var count = 0;
          for (var i = 0; i < this._nbHashes; i++) {
            if (this._signature[i] === other._signature[i]) {
              count++;
            }
          }
          return count / this._nbHashes;
        };
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], MinHash3.prototype, "_nbHashes", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Array)
        ], MinHash3.prototype, "_hashFunctions", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Array)
        ], MinHash3.prototype, "_signature", void 0);
        MinHash3 = __decorate([
          (0, exportable_1.AutoExportable)("MinHash", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_nbHashes")),
          __param(1, (0, exportable_1.Parameter)("_hashFunctions")),
          __metadata("design:paramtypes", [Number, Array])
        ], MinHash3);
        return MinHash3;
      })(base_filter_1.default)
    );
    exports.MinHash = MinHash2;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseRandom.js
var require_baseRandom = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseRandom.js"(exports, module) {
    var nativeFloor = Math.floor;
    var nativeRandom = Math.random;
    function baseRandom(lower, upper) {
      return lower + nativeFloor(nativeRandom() * (upper - lower + 1));
    }
    module.exports = baseRandom;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isIterateeCall.js
var require_isIterateeCall = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_isIterateeCall.js"(exports, module) {
    var eq = require_eq();
    var isArrayLike = require_isArrayLike();
    var isIndex = require_isIndex();
    var isObject = require_isObject();
    function isIterateeCall(value, index, object) {
      if (!isObject(object)) {
        return false;
      }
      var type = typeof index;
      if (type == "number" ? isArrayLike(object) && isIndex(index, object.length) : type == "string" && index in object) {
        return eq(object[index], value);
      }
      return false;
    }
    module.exports = isIterateeCall;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_trimmedEndIndex.js
var require_trimmedEndIndex = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_trimmedEndIndex.js"(exports, module) {
    var reWhitespace = /\s/;
    function trimmedEndIndex(string) {
      var index = string.length;
      while (index-- && reWhitespace.test(string.charAt(index))) {
      }
      return index;
    }
    module.exports = trimmedEndIndex;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseTrim.js
var require_baseTrim = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseTrim.js"(exports, module) {
    var trimmedEndIndex = require_trimmedEndIndex();
    var reTrimStart = /^\s+/;
    function baseTrim(string) {
      return string ? string.slice(0, trimmedEndIndex(string) + 1).replace(reTrimStart, "") : string;
    }
    module.exports = baseTrim;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toNumber.js
var require_toNumber = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toNumber.js"(exports, module) {
    var baseTrim = require_baseTrim();
    var isObject = require_isObject();
    var isSymbol = require_isSymbol();
    var NAN = 0 / 0;
    var reIsBadHex = /^[-+]0x[0-9a-f]+$/i;
    var reIsBinary = /^0b[01]+$/i;
    var reIsOctal = /^0o[0-7]+$/i;
    var freeParseInt = parseInt;
    function toNumber(value) {
      if (typeof value == "number") {
        return value;
      }
      if (isSymbol(value)) {
        return NAN;
      }
      if (isObject(value)) {
        var other = typeof value.valueOf == "function" ? value.valueOf() : value;
        value = isObject(other) ? other + "" : other;
      }
      if (typeof value != "string") {
        return value === 0 ? value : +value;
      }
      value = baseTrim(value);
      var isBinary = reIsBinary.test(value);
      return isBinary || reIsOctal.test(value) ? freeParseInt(value.slice(2), isBinary ? 2 : 8) : reIsBadHex.test(value) ? NAN : +value;
    }
    module.exports = toNumber;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toFinite.js
var require_toFinite = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toFinite.js"(exports, module) {
    var toNumber = require_toNumber();
    var INFINITY = 1 / 0;
    var MAX_INTEGER = 17976931348623157e292;
    function toFinite(value) {
      if (!value) {
        return value === 0 ? value : 0;
      }
      value = toNumber(value);
      if (value === INFINITY || value === -INFINITY) {
        var sign = value < 0 ? -1 : 1;
        return sign * MAX_INTEGER;
      }
      return value === value ? value : 0;
    }
    module.exports = toFinite;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/random.js
var require_random = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/random.js"(exports, module) {
    var baseRandom = require_baseRandom();
    var isIterateeCall = require_isIterateeCall();
    var toFinite = require_toFinite();
    var freeParseFloat = parseFloat;
    var nativeMin = Math.min;
    var nativeRandom = Math.random;
    function random(lower, upper, floating) {
      if (floating && typeof floating != "boolean" && isIterateeCall(lower, upper, floating)) {
        upper = floating = void 0;
      }
      if (floating === void 0) {
        if (typeof upper == "boolean") {
          floating = upper;
          upper = void 0;
        } else if (typeof lower == "boolean") {
          floating = lower;
          lower = void 0;
        }
      }
      if (lower === void 0 && upper === void 0) {
        lower = 0;
        upper = 1;
      } else {
        lower = toFinite(lower);
        if (upper === void 0) {
          upper = lower;
          lower = 0;
        } else {
          upper = toFinite(upper);
        }
      }
      if (lower > upper) {
        var temp = lower;
        lower = upper;
        upper = temp;
      }
      if (floating || lower % 1 || upper % 1) {
        var rand = nativeRandom();
        return nativeMin(lower + rand * (upper - lower + freeParseFloat("1e-" + ((rand + "").length - 1))), upper);
      }
      return baseRandom(lower, upper);
    }
    module.exports = random;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/min-hash-factory.js
var require_min_hash_factory = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/sketch/min-hash-factory.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var min_hash_1 = require_min_hash();
    var random_1 = __importDefault(require_random());
    function isPrime(x) {
      if (x !== 2 && x % 2 === 0) {
        return false;
      }
      for (var i = 2; i < Math.sqrt(x); i++) {
        if (x % i === 0) {
          return false;
        }
      }
      return true;
    }
    function closestPrime(x) {
      var i = 0;
      var stop = false;
      var to_return = i;
      while (!stop) {
        if (isPrime(x + i)) {
          to_return = x + i;
          stop = true;
        }
        i++;
      }
      return to_return;
    }
    var MinHashFactory = (
      /** @class */
      (function() {
        function MinHashFactory2(nbHashes, maxValue) {
          this._nbHashes = nbHashes;
          this._maxValue = maxValue;
          this._hashFunctions = [];
          var c = closestPrime(this._maxValue);
          for (var i = 0; i < this._nbHashes; i++) {
            var a = (0, random_1.default)(0, this._maxValue, false);
            var b = (0, random_1.default)(0, this._maxValue, false);
            this._hashFunctions.push({ a, b, c });
          }
        }
        MinHashFactory2.prototype.create = function() {
          return new min_hash_1.MinHash(this._nbHashes, this._hashFunctions);
        };
        return MinHashFactory2;
      })()
    );
    exports.default = MinHashFactory;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseFindIndex.js
var require_baseFindIndex = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseFindIndex.js"(exports, module) {
    function baseFindIndex(array, predicate, fromIndex, fromRight) {
      var length = array.length, index = fromIndex + (fromRight ? 1 : -1);
      while (fromRight ? index-- : ++index < length) {
        if (predicate(array[index], index, array)) {
          return index;
        }
      }
      return -1;
    }
    module.exports = baseFindIndex;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsNaN.js
var require_baseIsNaN = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIsNaN.js"(exports, module) {
    function baseIsNaN(value) {
      return value !== value;
    }
    module.exports = baseIsNaN;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_strictIndexOf.js
var require_strictIndexOf = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_strictIndexOf.js"(exports, module) {
    function strictIndexOf(array, value, fromIndex) {
      var index = fromIndex - 1, length = array.length;
      while (++index < length) {
        if (array[index] === value) {
          return index;
        }
      }
      return -1;
    }
    module.exports = strictIndexOf;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIndexOf.js
var require_baseIndexOf = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/_baseIndexOf.js"(exports, module) {
    var baseFindIndex = require_baseFindIndex();
    var baseIsNaN = require_baseIsNaN();
    var strictIndexOf = require_strictIndexOf();
    function baseIndexOf(array, value, fromIndex) {
      return value === value ? strictIndexOf(array, value, fromIndex) : baseFindIndex(array, baseIsNaN, fromIndex);
    }
    module.exports = baseIndexOf;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toInteger.js
var require_toInteger = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/toInteger.js"(exports, module) {
    var toFinite = require_toFinite();
    function toInteger(value) {
      var result = toFinite(value), remainder = result % 1;
      return result === result ? remainder ? result - remainder : result : 0;
    }
    module.exports = toInteger;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/indexOf.js
var require_indexOf = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/lodash@4.18.1/node_modules/lodash/indexOf.js"(exports, module) {
    var baseIndexOf = require_baseIndexOf();
    var toInteger = require_toInteger();
    var nativeMax = Math.max;
    function indexOf(array, value, fromIndex) {
      var length = array == null ? 0 : array.length;
      if (!length) {
        return -1;
      }
      var index = fromIndex == null ? 0 : toInteger(fromIndex);
      if (index < 0) {
        index = nativeMax(length + index, 0);
      }
      return baseIndexOf(array, value, index);
    }
    module.exports = indexOf;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/cuckoo/bucket.js
var require_bucket = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/cuckoo/bucket.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __importStar = exports && exports.__importStar || function(mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null) {
        for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
      }
      __setModuleDefault(result, mod);
      return result;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var eq_1 = __importDefault(require_eq());
    var indexOf_1 = __importDefault(require_indexOf());
    var utils = __importStar(require_utils());
    var exportable_1 = require_exportable();
    var exportable_2 = require_exportable();
    var Bucket = (
      /** @class */
      (function() {
        function Bucket2(size) {
          this._elements = utils.allocateArray(size, null);
          this._size = size;
          this._length = 0;
        }
        Bucket_1 = Bucket2;
        Object.defineProperty(Bucket2.prototype, "size", {
          /**
           * Get the maximum number of element in the bucket
           */
          get: function() {
            return this._size;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Bucket2.prototype, "length", {
          /**
           * Get the number of elements currenlty in the bucket
           */
          get: function() {
            return this._length;
          },
          enumerable: false,
          configurable: true
        });
        Bucket2.prototype.isFree = function() {
          return this._length < this._size;
        };
        Bucket2.prototype.nextEmptySlot = function() {
          return (0, indexOf_1.default)(this._elements, null);
        };
        Bucket2.prototype.at = function(index) {
          return this._elements[index];
        };
        Bucket2.prototype.add = function(element) {
          if (element === null || !this.isFree()) {
            return false;
          }
          this.set(this.nextEmptySlot(), element);
          this._length++;
          return true;
        };
        Bucket2.prototype.remove = function(element) {
          var index = (0, indexOf_1.default)(this._elements, element);
          if (index <= -1) {
            return false;
          }
          this.unset(index);
          return true;
        };
        Bucket2.prototype.has = function(element) {
          return (0, indexOf_1.default)(this._elements, element) > -1;
        };
        Bucket2.prototype.set = function(index, element) {
          this._elements[index] = element;
        };
        Bucket2.prototype.unset = function(index) {
          this._elements[index] = null;
          this._length--;
        };
        Bucket2.prototype.swapRandom = function(element, random) {
          if (random === void 0) {
            random = Math.random;
          }
          var index = utils.randomInt(0, this._length - 1, random);
          var tmp = this._elements[index];
          this._elements[index] = element;
          return tmp;
        };
        Bucket2.prototype.swap = function(index, element) {
          var tmp = this._elements[index];
          this._elements[index] = element;
          return tmp;
        };
        Bucket2.prototype.equals = function(bucket) {
          if (this._size !== bucket.size || this._length !== bucket.length)
            return false;
          return this._elements.every(function(elt, index) {
            return (0, eq_1.default)(bucket.at(index), elt);
          });
        };
        var Bucket_1;
        Bucket2 = Bucket_1 = __decorate([
          (0, exportable_1.Exportable)({
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            export: (0, exportable_2.cloneObject)("Bucket", "_size", "_elements"),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            import: function(json) {
              if (json.type !== "Bucket" || !("_size" in json), !("_elements" in json)) {
                throw new Error("Cannot create a Bucket from a JSON export which does not represent a bucket");
              }
              var bucket = new Bucket_1(json._size);
              json._elements.forEach(function(elt, i) {
                if (elt !== null) {
                  bucket._elements[i] = elt;
                  bucket._length++;
                }
              });
              return bucket;
            }
          }),
          __metadata("design:paramtypes", [Number])
        ], Bucket2);
        return Bucket2;
      })()
    );
    exports.default = Bucket;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/cuckoo/cuckoo-filter.js
var require_cuckoo_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/cuckoo/cuckoo-filter.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var bucket_1 = __importDefault(require_bucket());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    function computeFingerpintLength(size, rate) {
      var f = Math.ceil(Math.log2(1 / rate) + Math.log2(2 * size));
      return Math.ceil(f / 8);
    }
    var CuckooFilter = (
      /** @class */
      (function(_super) {
        __extends(CuckooFilter2, _super);
        function CuckooFilter2(size, fLength, bucketSize, maxKicks) {
          if (maxKicks === void 0) {
            maxKicks = 500;
          }
          var _this = _super.call(this) || this;
          _this._filter = (0, utils_1.allocateArray)(size, function() {
            return new bucket_1.default(bucketSize);
          });
          _this._size = size;
          _this._bucketSize = bucketSize;
          _this._fingerprintLength = fLength;
          _this._length = 0;
          _this._maxKicks = maxKicks;
          return _this;
        }
        CuckooFilter_1 = CuckooFilter2;
        CuckooFilter2.create = function(size, errorRate, bucketSize, maxKicks) {
          if (bucketSize === void 0) {
            bucketSize = 4;
          }
          if (maxKicks === void 0) {
            maxKicks = 500;
          }
          var fl = computeFingerpintLength(bucketSize, errorRate);
          var capacity = Math.ceil(size / bucketSize / 0.955);
          return new CuckooFilter_1(capacity, fl, bucketSize, maxKicks);
        };
        CuckooFilter2.from = function(items, errorRate, bucketSize, maxKicks) {
          if (bucketSize === void 0) {
            bucketSize = 4;
          }
          if (maxKicks === void 0) {
            maxKicks = 500;
          }
          var array = Array.from(items);
          var filter = CuckooFilter_1.create(array.length, errorRate, bucketSize, maxKicks);
          array.forEach(function(item) {
            return filter.add(item);
          });
          return filter;
        };
        Object.defineProperty(CuckooFilter2.prototype, "size", {
          /**
           * Get the filter size
           */
          get: function() {
            return this._size;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CuckooFilter2.prototype, "fullSize", {
          /**
           * Get the filter full size, i.e., the total number of cells
           */
          get: function() {
            return this.size * this.bucketSize;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CuckooFilter2.prototype, "length", {
          /**
           * Get the filter length, i.e. the current number of elements in the filter
           */
          get: function() {
            return this._length;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CuckooFilter2.prototype, "fingerprintLength", {
          /**
           * Get the length of the fingerprints in the filter
           */
          get: function() {
            return this._fingerprintLength;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CuckooFilter2.prototype, "bucketSize", {
          /**
           * Get the size of the buckets in the filter
           */
          get: function() {
            return this._bucketSize;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(CuckooFilter2.prototype, "maxKicks", {
          /**
           * Get the max number of kicks when resolving collision at insertion
           */
          get: function() {
            return this._maxKicks;
          },
          enumerable: false,
          configurable: true
        });
        CuckooFilter2.prototype.add = function(element, throwError, destructive) {
          if (throwError === void 0) {
            throwError = false;
          }
          if (destructive === void 0) {
            destructive = false;
          }
          var locations = this._locations(element);
          if (this._filter[locations.firstIndex].isFree()) {
            this._filter[locations.firstIndex].add(locations.fingerprint);
          } else if (this._filter[locations.secondIndex].isFree()) {
            this._filter[locations.secondIndex].add(locations.fingerprint);
          } else {
            var index = this.random() < 0.5 ? locations.firstIndex : locations.secondIndex;
            var movedElement = locations.fingerprint;
            var logs = [];
            for (var nbTry = 0; nbTry < this._maxKicks; nbTry++) {
              var rndIndex = (0, utils_1.randomInt)(0, this._filter[index].length - 1, this.random);
              var tmp = this._filter[index].at(rndIndex);
              logs.push([index, rndIndex, tmp]);
              this._filter[index].set(rndIndex, movedElement);
              movedElement = tmp;
              var newHash = this._hashing.hashAsInt(movedElement, this.seed);
              index = Math.abs(index ^ Math.abs(newHash)) % this._filter.length;
              if (this._filter[index].isFree()) {
                this._filter[index].add(movedElement);
                this._length++;
                return true;
              }
            }
            if (!destructive) {
              for (var i = logs.length - 1; i >= 0; i--) {
                var log = logs[i];
                this._filter[log[0]].set(log[1], log[2]);
              }
            }
            if (throwError) {
              throw new Error(
                'The Cuckoo Filter is full, cannot insert element "'.concat(element, '"')
                // eslint-disable-line @typescript-eslint/restrict-template-expressions
              );
            } else {
              return false;
            }
          }
          this._length++;
          return true;
        };
        CuckooFilter2.prototype.remove = function(element) {
          var locations = this._locations(element);
          if (this._filter[locations.firstIndex].has(locations.fingerprint)) {
            this._filter[locations.firstIndex].remove(locations.fingerprint);
            this._length--;
            return true;
          } else if (this._filter[locations.secondIndex].has(locations.fingerprint)) {
            this._filter[locations.secondIndex].remove(locations.fingerprint);
            this._length--;
            return true;
          }
          return false;
        };
        CuckooFilter2.prototype.has = function(element) {
          var locations = this._locations(element);
          return this._filter[locations.firstIndex].has(locations.fingerprint) || this._filter[locations.secondIndex].has(locations.fingerprint);
        };
        CuckooFilter2.prototype.rate = function() {
          var load = this._computeHashTableLoad();
          var c = this._fingerprintLength / load.load;
          return Math.pow(2, Math.log2(2 * this._bucketSize) - load.load * c);
        };
        CuckooFilter2.prototype._computeHashTableLoad = function() {
          var max = this._filter.length * this._bucketSize;
          var used = this._filter.reduce(function(acc, val) {
            return acc + val.length;
          }, 0);
          return {
            used,
            free: max - used,
            size: max,
            load: used / max
          };
        };
        CuckooFilter2.prototype._locations = function(element) {
          var hashes = this._hashing.hashIntAndString(element, this.seed);
          var hash = hashes.int;
          if (this._fingerprintLength > hashes.string.length) {
            throw new Error("The fingerprint length (".concat(this._fingerprintLength, ") is higher than the hash length (").concat(hashes.string.length, "). Please reduce the fingerprint length or report if it is an unexpected behavior."));
          }
          var fingerprint = hashes.string.substring(0, this._fingerprintLength);
          var firstIndex = Math.abs(hash);
          var secondHash = Math.abs(this._hashing.hashAsInt(fingerprint, this.seed));
          var secondIndex = Math.abs(firstIndex ^ secondHash);
          var res = {
            fingerprint,
            firstIndex: firstIndex % this._size,
            secondIndex: secondIndex % this._size
          };
          return res;
        };
        CuckooFilter2.prototype.equals = function(filter) {
          var i = 0;
          var res = true;
          while (res && i < this._filter.length) {
            var bucket = this._filter[i];
            if (!filter._filter[i].equals(bucket)) {
              res = false;
            }
            i++;
          }
          return res;
        };
        var CuckooFilter_1;
        CuckooFilter2 = CuckooFilter_1 = __decorate([
          (0, exportable_1.Exportable)({
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            export: (0, exportable_1.cloneObject)("CuckooFilter", "_size", "_fingerprintLength", "_length", "_maxKicks", "_filter", "_seed"),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            import: function(json) {
              if (json.type !== "CuckooFilter" || !("_size" in json) || !("_fingerprintLength" in json) || !("_length" in json) || !("_maxKicks" in json) || !("_filter" in json) || !("_seed" in json)) {
                throw new Error("Cannot create a CuckooFilter from a JSON export which does not represent a cuckoo filter");
              }
              var filter = new CuckooFilter_1(json._size, json._fingerprintLength, json._bucketSize, json._maxKicks);
              filter._length = json._length;
              filter._filter = json._filter.map(function(j) {
                var bucket = new bucket_1.default(j._size);
                j._elements.forEach(function(elt, i) {
                  if (elt !== null) {
                    bucket._elements[i] = elt;
                    bucket._length++;
                  }
                });
                return bucket;
              });
              filter.seed = json._seed;
              return filter;
            }
          }),
          __metadata("design:paramtypes", [Number, Number, Number, Object])
        ], CuckooFilter2);
        return CuckooFilter2;
      })(base_filter_1.default)
    );
    exports.default = CuckooFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/iblt/cell.js
var require_cell = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/iblt/cell.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var utils_1 = require_utils();
    var exportable_1 = require_exportable();
    var base_filter_1 = __importDefault(require_base_filter());
    var inspect = /* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom");
    var Cell = (
      /** @class */
      (function(_super) {
        __extends(Cell2, _super);
        function Cell2(idSum, hashSum, count) {
          var _this = _super.call(this) || this;
          _this._idSum = idSum;
          _this._hashSum = hashSum;
          _this._count = count;
          return _this;
        }
        Cell_1 = Cell2;
        Cell2.empty = function() {
          return new Cell_1(Buffer.allocUnsafe(0).fill(0), Buffer.allocUnsafe(0).fill(0), 0);
        };
        Cell2.prototype[inspect] = function() {
          return "Cell:<".concat(JSON.stringify(this._idSum.toJSON().data), ", ").concat(JSON.stringify(this._hashSum.toJSON().data), ", ").concat(this._count, ">");
        };
        Object.defineProperty(Cell2.prototype, "idSum", {
          /**
           * Get the id sum of the Cell (The XOR of all element inserted in that cell)
           */
          get: function() {
            return this._idSum;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Cell2.prototype, "hashSum", {
          /**
           * Get the hash sum of the Cell (The XOR of all hashed element in that cell)
           */
          get: function() {
            return this._hashSum;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(Cell2.prototype, "count", {
          /**
           * Get the number of elements inserted in that cell
           */
          get: function() {
            return this._count;
          },
          enumerable: false,
          configurable: true
        });
        Cell2.prototype.add = function(idSum, hashSum) {
          this._idSum = (0, utils_1.xorBuffer)(this._idSum, idSum);
          this._hashSum = (0, utils_1.xorBuffer)(this._hashSum, hashSum);
          this._count++;
        };
        Cell2.prototype.xorm = function(cell) {
          return new Cell_1((0, utils_1.xorBuffer)(this._idSum, cell.idSum), (0, utils_1.xorBuffer)(this._hashSum, cell.hashSum), this._count - cell.count);
        };
        Cell2.prototype.isEmpty = function() {
          return this._idSum.equals(Buffer.from("")) && this._hashSum.equals(Buffer.from("")) && this._count === 0;
        };
        Cell2.prototype.equals = function(cell) {
          return this._count === cell.count && this._idSum.equals(cell.idSum) && this._hashSum.equals(cell.hashSum);
        };
        Cell2.prototype.isPure = function() {
          if (this.isEmpty() || this._count !== 1 && this._count !== -1) {
            return false;
          }
          var hashes = this._hashing.hashTwiceAsString(JSON.stringify(this._idSum.toJSON()), this.seed);
          return this._hashSum.equals(Buffer.from(hashes.first));
        };
        var Cell_1;
        __decorate([
          (0, exportable_1.Field)(function(elt) {
            return elt.toString();
          }, Buffer.from),
          __metadata(
            "design:type",
            Buffer
            // eslint-disable-next-line @typescript-eslint/unbound-method
          )
        ], Cell2.prototype, "_idSum", void 0);
        __decorate([
          (0, exportable_1.Field)(function(elt) {
            return elt.toString();
          }, Buffer.from),
          __metadata("design:type", Buffer)
        ], Cell2.prototype, "_hashSum", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], Cell2.prototype, "_count", void 0);
        Cell2 = Cell_1 = __decorate([
          (0, exportable_1.AutoExportable)("Cell", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_idSum")),
          __param(1, (0, exportable_1.Parameter)("_hashSum")),
          __param(2, (0, exportable_1.Parameter)("_count")),
          __metadata("design:paramtypes", [
            Buffer,
            Buffer,
            Number
          ])
        ], Cell2);
        return Cell2;
      })(base_filter_1.default)
    );
    exports.default = Cell;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/iblt/invertible-bloom-lookup-tables.js
var require_invertible_bloom_lookup_tables = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/iblt/invertible-bloom-lookup-tables.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __generator = exports && exports.__generator || function(thisArg, body) {
      var _ = { label: 0, sent: function() {
        if (t[0] & 1) throw t[1];
        return t[1];
      }, trys: [], ops: [] }, f, y, t, g;
      return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
        return this;
      }), g;
      function verb(n) {
        return function(v) {
          return step([n, v]);
        };
      }
      function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
          if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
          if (y = 0, t) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
        if (op[0] & 5) throw op[1];
        return { value: op[0] ? op[1] : void 0, done: true };
      }
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var cell_1 = __importDefault(require_cell());
    var exportable_1 = require_exportable();
    var utils_1 = require_utils();
    var formulas_1 = require_formulas();
    var InvertibleBloomFilter = (
      /** @class */
      (function(_super) {
        __extends(InvertibleBloomFilter2, _super);
        function InvertibleBloomFilter2(size, hashCount) {
          if (hashCount === void 0) {
            hashCount = 3;
          }
          var _this = _super.call(this) || this;
          if (Buffer === void 0) {
            throw new Error('No native Buffer implementation bound in your JavaScript env. If you are in a Web browser, consider importing the polyfill "feross/buffer" (https://github.com/feross/buffer).');
          }
          if (hashCount <= 0) {
            throw new Error("The hashCount must be a non-zero, positive integer");
          }
          _this._size = size;
          _this._hashCount = hashCount;
          _this._elements = (0, utils_1.allocateArray)(_this._size, function() {
            return cell_1.default.empty();
          });
          return _this;
        }
        InvertibleBloomFilter_1 = InvertibleBloomFilter2;
        InvertibleBloomFilter2.create = function(nbItems, errorRate) {
          var size = (0, formulas_1.optimalFilterSize)(nbItems, errorRate);
          var nbHashes = (0, formulas_1.optimalHashes)(size, nbItems);
          return new InvertibleBloomFilter_1(size, nbHashes);
        };
        InvertibleBloomFilter2.from = function(items, errorRate) {
          var array = Array.from(items);
          var filter = InvertibleBloomFilter_1.create(array.length, errorRate);
          array.forEach(function(item) {
            return filter.add(item);
          });
          return filter;
        };
        Object.defineProperty(InvertibleBloomFilter2.prototype, "hashCount", {
          /**
           * Return the number of hash functions used
           * @return {Number}
           */
          get: function() {
            return this._hashCount;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(InvertibleBloomFilter2.prototype, "size", {
          /**
           * Get the number of cells of the filter
           */
          get: function() {
            return this._size;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(InvertibleBloomFilter2.prototype, "length", {
          /**
           * Get the number of elements added in the filter
           * Complexity in time: O(alpha*d)
           */
          get: function() {
            return this._elements.reduce(function(a, b) {
              return a + b.count;
            }, 0) / this._hashCount;
          },
          enumerable: false,
          configurable: true
        });
        Object.defineProperty(InvertibleBloomFilter2.prototype, "elements", {
          /**
           * Return the cells used to store elements in this InvertibleBloomFilter
           */
          get: function() {
            return this._elements;
          },
          enumerable: false,
          configurable: true
        });
        InvertibleBloomFilter2.prototype.add = function(element) {
          var hashes = this._hashing.hashTwiceAsString(JSON.stringify(element.toJSON()), this.seed);
          var indexes = this._hashing.getDistinctIndexes(hashes.first, this._size, this._hashCount, this.seed);
          for (var i = 0; i < this._hashCount; ++i) {
            this._elements[indexes[i]].add(element, Buffer.from(hashes.first));
          }
        };
        InvertibleBloomFilter2.prototype.remove = function(element) {
          var hashes = this._hashing.hashTwiceAsString(JSON.stringify(element.toJSON()), this.seed);
          var indexes = this._hashing.getDistinctIndexes(hashes.first, this._size, this._hashCount, this.seed);
          for (var i = 0; i < this._hashCount; ++i) {
            this._elements[indexes[i]] = this._elements[indexes[i]].xorm(new cell_1.default(Buffer.from(element), Buffer.from(hashes.first), 1));
          }
          return true;
        };
        InvertibleBloomFilter2.prototype.has = function(element) {
          var hashes = this._hashing.hashTwiceAsString(JSON.stringify(element.toJSON()), this.seed);
          var indexes = this._hashing.getDistinctIndexes(hashes.first, this._size, this._hashCount, this.seed);
          for (var i = 0; i < this._hashCount; ++i) {
            if (this._elements[indexes[i]].count === 0) {
              return false;
            } else if (this._elements[indexes[i]].count === 1) {
              if (this._elements[indexes[i]].idSum.equals(element)) {
                return true;
              } else {
                return false;
              }
            }
          }
          return true;
        };
        InvertibleBloomFilter2.prototype.listEntries = function() {
          var that = this;
          var seenBefore = [];
          return (function() {
            var _loop_1, index, state_1;
            return __generator(this, function(_a) {
              switch (_a.label) {
                case 0:
                  _loop_1 = function(index2) {
                    var localCell;
                    return __generator(this, function(_b) {
                      switch (_b.label) {
                        case 0:
                          localCell = that._elements[index2];
                          if (!(localCell.count > 0 && seenBefore.findIndex(function(b) {
                            return b.equals(localCell.idSum);
                          }) === -1)) return [3, 3];
                          if (!that.has(localCell.idSum)) return [3, 2];
                          seenBefore.push(localCell.idSum);
                          return [4, localCell.idSum];
                        case 1:
                          _b.sent();
                          return [3, 3];
                        case 2:
                          return [2, { value: false }];
                        case 3:
                          return [
                            2
                            /*return*/
                          ];
                      }
                    });
                  };
                  index = 0;
                  _a.label = 1;
                case 1:
                  if (!(index < that._elements.length - 1)) return [3, 4];
                  return [5, _loop_1(index)];
                case 2:
                  state_1 = _a.sent();
                  if (typeof state_1 === "object")
                    return [2, state_1.value];
                  _a.label = 3;
                case 3:
                  index++;
                  return [3, 1];
                case 4:
                  return [2, true];
              }
            });
          })();
        };
        InvertibleBloomFilter2.prototype.substract = function(iblt) {
          if (this.size !== iblt.size) {
            throw new Error("The two Invertible Bloom Filters must be of the same size");
          }
          var res = new InvertibleBloomFilter_1(iblt._size, iblt._hashCount);
          res.seed = this.seed;
          for (var i = 0; i < this.size; ++i) {
            res._elements[i] = this._elements[i].xorm(iblt._elements[i]);
          }
          return res;
        };
        InvertibleBloomFilter2.prototype.equals = function(iblt) {
          if (iblt._size !== this._size || iblt._hashCount !== this._hashCount || iblt.seed !== this.seed) {
            return false;
          } else {
            for (var i = 0; i < iblt._elements.length; ++i) {
              if (!iblt._elements[i].equals(this._elements[i])) {
                return false;
              }
            }
            return true;
          }
        };
        InvertibleBloomFilter2.prototype.decode = function(additional, missing) {
          if (additional === void 0) {
            additional = [];
          }
          if (missing === void 0) {
            missing = [];
          }
          var pureList = [];
          var cell = null;
          for (var i = 0; i < this._elements.length; ++i) {
            cell = this._elements[i];
            if (cell.isPure()) {
              pureList.push(i);
            }
          }
          while (pureList.length !== 0) {
            cell = this._elements[pureList.pop()];
            var id = cell.idSum;
            var c = cell.count;
            if (cell.isPure()) {
              if (c === 1) {
                additional.push(id);
              } else if (c === -1) {
                missing.push(id);
              } else {
                throw new Error("Please report, not possible");
              }
              var hashes = this._hashing.hashTwiceAsString(JSON.stringify(id.toJSON()), this.seed);
              var indexes = this._hashing.getDistinctIndexes(hashes.first, this._size, this._hashCount, this.seed);
              for (var i = 0; i < indexes.length; ++i) {
                this._elements[indexes[i]] = this._elements[indexes[i]].xorm(new cell_1.default(id, Buffer.from(hashes.first), c));
                if (this._elements[indexes[i]].isPure()) {
                  pureList.push(indexes[i]);
                }
              }
            }
          }
          if (this._elements.findIndex(function(e) {
            return !e.isEmpty();
          }) > -1) {
            return {
              success: false,
              reason: {
                cell,
                iblt: this
              },
              additional,
              missing
            };
          } else {
            return {
              success: true,
              additional,
              missing
            };
          }
        };
        var InvertibleBloomFilter_1;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], InvertibleBloomFilter2.prototype, "_size", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], InvertibleBloomFilter2.prototype, "_hashCount", void 0);
        __decorate([
          (0, exportable_1.Field)(void 0, function(json) {
            var res = json.map(function(elt) {
              var c = new cell_1.default(Buffer.from(elt._idSum), Buffer.from(elt._hashSum), elt._count);
              c.seed = elt._seed;
              return c;
            });
            return res;
          }),
          __metadata("design:type", Array)
        ], InvertibleBloomFilter2.prototype, "_elements", void 0);
        InvertibleBloomFilter2 = InvertibleBloomFilter_1 = __decorate([
          (0, exportable_1.AutoExportable)("InvertibleBloomFilter", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_size")),
          __param(1, (0, exportable_1.Parameter)("_hashCount")),
          __metadata("design:paramtypes", [Number, Object])
        ], InvertibleBloomFilter2);
        return InvertibleBloomFilter2;
      })(base_filter_1.default)
    );
    exports.default = InvertibleBloomFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/hashing/deprecated_hashing.js
var require_deprecated_hashing = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/hashing/deprecated_hashing.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var utils_1 = require_utils();
    var hashing_1 = __importDefault(require_hashing());
    var DeprecatedHashing = (
      /** @class */
      (function(_super) {
        __extends(DeprecatedHashing2, _super);
        function DeprecatedHashing2() {
          var _this = _super !== null && _super.apply(this, arguments) || this;
          _this.doubleHashing = function(n, hashA, hashB, size) {
            return Math.abs((hashA + n * hashB) % size);
          };
          return _this;
        }
        DeprecatedHashing2.prototype.getIndexes = function(element, size, hashCount, seed) {
          return this.getDistinctIndexes(element, size, hashCount, seed);
        };
        DeprecatedHashing2.prototype.getDistinctIndexes = function(element, size, number, seed) {
          var _this = this;
          if (seed === void 0) {
            seed = (0, utils_1.getDefaultSeed)();
          }
          var getDistinctIndicesBis = function(n, elem, size2, count, indexes) {
            if (indexes === void 0) {
              indexes = [];
            }
            if (indexes.length === count) {
              return indexes;
            } else {
              var hashes = _this.hashTwice(elem, seed + size2 % n);
              var ind = _this.doubleHashing(n, hashes.first, hashes.second, size2);
              if (indexes.includes(ind)) {
                return getDistinctIndicesBis(n + 1, elem, size2, count, indexes);
              } else {
                indexes.push(ind);
                return getDistinctIndicesBis(n + 1, elem, size2, count, indexes);
              }
            }
          };
          return getDistinctIndicesBis(1, element, size, number);
        };
        return DeprecatedHashing2;
      })(hashing_1.default)
    );
    exports.default = DeprecatedHashing;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/scalable-bloom-filter.js
var require_scalable_bloom_filter = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/bloom/scalable-bloom-filter.js"(exports) {
    "use strict";
    var __extends = exports && exports.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        if (typeof b !== "function" && b !== null)
          throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    var __decorate = exports && exports.__decorate || function(decorators, target, key, desc) {
      var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
      if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
      else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
      return c > 3 && r && Object.defineProperty(target, key, r), r;
    };
    var __metadata = exports && exports.__metadata || function(k, v) {
      if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
    };
    var __param = exports && exports.__param || function(paramIndex, decorator) {
      return function(target, key) {
        decorator(target, key, paramIndex);
      };
    };
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    var base_filter_1 = __importDefault(require_base_filter());
    var exportable_1 = require_exportable();
    var partitioned_bloom_filter_1 = __importDefault(require_partitioned_bloom_filter());
    var seedrandom_1 = __importDefault(require_seedrandom2());
    var ScalableBloomFilter = (
      /** @class */
      (function(_super) {
        __extends(ScalableBloomFilter2, _super);
        function ScalableBloomFilter2(_initial_size, _error_rate, _ratio) {
          if (_initial_size === void 0) {
            _initial_size = 8;
          }
          if (_error_rate === void 0) {
            _error_rate = 0.01;
          }
          if (_ratio === void 0) {
            _ratio = 0.5;
          }
          var _this = _super.call(this) || this;
          _this._filters = [];
          _this._initial_size = _initial_size;
          _this._error_rate = _error_rate;
          _this._ratio = _ratio;
          _this._filters.push(partitioned_bloom_filter_1.default.create(_this._initial_size, _this._error_rate, _this._ratio));
          _this._filters[_this._filters.length - 1].seed = _this.seed;
          return _this;
        }
        ScalableBloomFilter_1 = ScalableBloomFilter2;
        Object.defineProperty(ScalableBloomFilter2.prototype, "seed", {
          /**
           * @override
           * Return the current seed.
           * For obscure reason we must code this function...
           */
          get: function() {
            return this._seed;
          },
          /**
           * @override
           * Set the seed for this structure. If you override the seed after adding data,
           * all the filters will be updated and you may get wrong indexes for already indexed data
           * due to the seed change. So only change it once before adding data.
           * @param  seed the new seed that will be used in this structure
           */
          set: function(seed) {
            var _this = this;
            this._seed = seed;
            this._rng = (0, seedrandom_1.default)("".concat(this._seed));
            this._filters.forEach(function(filter) {
              filter.seed = _this.seed;
            });
          },
          enumerable: false,
          configurable: true
        });
        ScalableBloomFilter2.prototype.add = function(element) {
          var currentFilter = this._filters[this._filters.length - 1];
          if (currentFilter._currentload() > currentFilter._loadFactor) {
            var newSize = this._initial_size * Math.pow(ScalableBloomFilter_1._s, this._filters.length + 1) * Math.LN2;
            var newErrorRate = this._error_rate * Math.pow(this._ratio, this._filters.length);
            this._filters.push(partitioned_bloom_filter_1.default.create(newSize, newErrorRate, this._ratio));
            this._filters[this._filters.length - 1].seed = this.seed;
          }
          this._filters[this._filters.length - 1].add(element);
        };
        ScalableBloomFilter2.prototype.has = function(element) {
          return this._filters.some(function(filter) {
            return filter.has(element);
          });
        };
        ScalableBloomFilter2.prototype.capacity = function() {
          return this._filters.map(function(f) {
            return f._capacity;
          }).reduce(function(p, c) {
            return p + c;
          }, 0);
        };
        ScalableBloomFilter2.prototype.rate = function() {
          return this._filters[this._filters.length - 1].rate();
        };
        ScalableBloomFilter2.prototype.equals = function(filter) {
          if (this.seed !== filter.seed || this._ratio !== filter._ratio || this.capacity() !== filter.capacity()) {
            return false;
          }
          return this._filters.every(function(currentFilter, index) {
            return filter._filters[index].equals(currentFilter);
          });
        };
        ScalableBloomFilter2.create = function(_size, _error_rate, _ratio) {
          if (_ratio === void 0) {
            _ratio = 0.5;
          }
          return new ScalableBloomFilter_1(_size, _error_rate, _ratio);
        };
        var ScalableBloomFilter_1;
        ScalableBloomFilter2._s = 2;
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], ScalableBloomFilter2.prototype, "_initial_size", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], ScalableBloomFilter2.prototype, "_error_rate", void 0);
        __decorate([
          (0, exportable_1.Field)(),
          __metadata("design:type", Number)
        ], ScalableBloomFilter2.prototype, "_ratio", void 0);
        __decorate([
          (0, exportable_1.Field)(
            function(filters) {
              return filters.map(function(filter) {
                return filter.saveAsJSON();
              });
            },
            // eslint-disable-line @typescript-eslint/no-unsafe-return
            function(array) {
              return array.map(function(data) {
                return partitioned_bloom_filter_1.default.fromJSON(data);
              });
            }
          ),
          __metadata("design:type", Array)
        ], ScalableBloomFilter2.prototype, "_filters", void 0);
        ScalableBloomFilter2 = ScalableBloomFilter_1 = __decorate([
          (0, exportable_1.AutoExportable)("ScalableBloomFilter", ["_seed"]),
          __param(0, (0, exportable_1.Parameter)("_initial_size")),
          __param(1, (0, exportable_1.Parameter)("_error_rate")),
          __param(2, (0, exportable_1.Parameter)("_ratio")),
          __metadata("design:paramtypes", [Object, Object, Object])
        ], ScalableBloomFilter2);
        return ScalableBloomFilter2;
      })(base_filter_1.default)
    );
    exports.default = ScalableBloomFilter;
  }
});

// ../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/api.js
var require_api = __commonJS({
  "../../dsh-experiment/token-opt/node_modules/.pnpm/bloom-filters@3.0.4/node_modules/bloom-filters/dist/api.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ScalableBloomFilter = exports.DeprecatedHashing = exports.Hashing = exports.Cell = exports.InvertibleBloomFilter = exports.CuckooFilter = exports.MinHashFactory = exports.MinHash = exports.TopK = exports.HyperLogLog = exports.CountMinSketch = exports.PartitionedBloomFilter = exports.CountingBloomFilter = exports.XorFilter = exports.BitSet = exports.BloomFilter = exports.BaseFilter = void 0;
    var base_filter_1 = require_base_filter();
    Object.defineProperty(exports, "BaseFilter", { enumerable: true, get: function() {
      return __importDefault(base_filter_1).default;
    } });
    var bloom_filter_1 = require_bloom_filter();
    Object.defineProperty(exports, "BloomFilter", { enumerable: true, get: function() {
      return __importDefault(bloom_filter_1).default;
    } });
    var bit_set_1 = require_bit_set();
    Object.defineProperty(exports, "BitSet", { enumerable: true, get: function() {
      return __importDefault(bit_set_1).default;
    } });
    var xor_filter_1 = require_xor_filter();
    Object.defineProperty(exports, "XorFilter", { enumerable: true, get: function() {
      return __importDefault(xor_filter_1).default;
    } });
    var counting_bloom_filter_1 = require_counting_bloom_filter();
    Object.defineProperty(exports, "CountingBloomFilter", { enumerable: true, get: function() {
      return __importDefault(counting_bloom_filter_1).default;
    } });
    var partitioned_bloom_filter_1 = require_partitioned_bloom_filter();
    Object.defineProperty(exports, "PartitionedBloomFilter", { enumerable: true, get: function() {
      return __importDefault(partitioned_bloom_filter_1).default;
    } });
    var count_min_sketch_1 = require_count_min_sketch();
    Object.defineProperty(exports, "CountMinSketch", { enumerable: true, get: function() {
      return __importDefault(count_min_sketch_1).default;
    } });
    var hyperloglog_1 = require_hyperloglog();
    Object.defineProperty(exports, "HyperLogLog", { enumerable: true, get: function() {
      return __importDefault(hyperloglog_1).default;
    } });
    var topk_1 = require_topk();
    Object.defineProperty(exports, "TopK", { enumerable: true, get: function() {
      return __importDefault(topk_1).default;
    } });
    var min_hash_1 = require_min_hash();
    Object.defineProperty(exports, "MinHash", { enumerable: true, get: function() {
      return min_hash_1.MinHash;
    } });
    var min_hash_factory_1 = require_min_hash_factory();
    Object.defineProperty(exports, "MinHashFactory", { enumerable: true, get: function() {
      return __importDefault(min_hash_factory_1).default;
    } });
    var cuckoo_filter_1 = require_cuckoo_filter();
    Object.defineProperty(exports, "CuckooFilter", { enumerable: true, get: function() {
      return __importDefault(cuckoo_filter_1).default;
    } });
    var invertible_bloom_lookup_tables_1 = require_invertible_bloom_lookup_tables();
    Object.defineProperty(exports, "InvertibleBloomFilter", { enumerable: true, get: function() {
      return __importDefault(invertible_bloom_lookup_tables_1).default;
    } });
    var cell_1 = require_cell();
    Object.defineProperty(exports, "Cell", { enumerable: true, get: function() {
      return __importDefault(cell_1).default;
    } });
    var hashing_1 = require_hashing();
    Object.defineProperty(exports, "Hashing", { enumerable: true, get: function() {
      return __importDefault(hashing_1).default;
    } });
    var deprecated_hashing_1 = require_deprecated_hashing();
    Object.defineProperty(exports, "DeprecatedHashing", { enumerable: true, get: function() {
      return __importDefault(deprecated_hashing_1).default;
    } });
    var scalable_bloom_filter_1 = require_scalable_bloom_filter();
    Object.defineProperty(exports, "ScalableBloomFilter", { enumerable: true, get: function() {
      return __importDefault(scalable_bloom_filter_1).default;
    } });
  }
});

// shared/result.ts
function isModelFacing(exec, result, decision) {
  return decision.kind === "accept" && !Object.hasOwn(decision, "value") && exec.parent === void 0 && !result.isError;
}
function resultText(result, decision) {
  const content = decision.content ?? result.content;
  if (content.length === 0 || !content.every((block) => block.type === "text")) return void 0;
  return content.map((block) => block.type === "text" ? block.text : "").join("");
}
function withText(decision, text) {
  return { kind: "accept", content: [{ type: "text", text }], ...decision.additionalContexts === void 0 ? {} : { additionalContexts: decision.additionalContexts } };
}
function perSession(plugin, make) {
  const states = /* @__PURE__ */ new WeakMap();
  return (exec) => {
    const session = exec.agent?.session;
    if (session === void 0) throw new Error(`${plugin}: no session for ${exec.name} ${exec.callId}`);
    let state = states.get(session);
    if (state === void 0) {
      state = make(session);
      states.set(session, state);
    }
    return state;
  };
}

// shared/stats.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
function statsWriter(plugin, statsFile) {
  mkdirSync(dirname(statsFile), { recursive: true });
  return (fields) => appendFileSync(statsFile, `${JSON.stringify({ plugin, ...fields })}
`);
}

// plugins/minhash-collapse/core.ts
var import_bloom_filters = __toESM(require_api(), 1);
import { createHash } from "node:crypto";

// ../../dsh-experiment/token-opt/node_modules/.pnpm/pure-rand@8.4.2/node_modules/pure-rand/lib/esm/distribution/uniformInt.js
function uniformIntInternal(rng, rangeSize) {
  const MaxAllowed = rangeSize > 2 ? ~~(4294967296 / rangeSize) * rangeSize : 4294967296;
  let deltaV = rng.next() + 2147483648;
  while (deltaV >= MaxAllowed) deltaV = rng.next() + 2147483648;
  return deltaV % rangeSize;
}
function fromNumberToArrayInt64(out, n) {
  if (n < 0) {
    const posN = -n;
    out.sign = -1;
    out.data[0] = ~~(posN / 4294967296);
    out.data[1] = posN >>> 0;
  } else {
    out.sign = 1;
    out.data[0] = ~~(n / 4294967296);
    out.data[1] = n >>> 0;
  }
  return out;
}
function substractArrayInt64(out, arrayIntA, arrayIntB) {
  const lowA = arrayIntA.data[1];
  const highA = arrayIntA.data[0];
  const signA = arrayIntA.sign;
  const lowB = arrayIntB.data[1];
  const highB = arrayIntB.data[0];
  const signB = arrayIntB.sign;
  out.sign = 1;
  if (signA === 1 && signB === -1) {
    const low2 = lowA + lowB;
    const high = highA + highB + (low2 > 4294967295 ? 1 : 0);
    out.data[0] = high >>> 0;
    out.data[1] = low2 >>> 0;
    return out;
  }
  let lowFirst = lowA;
  let highFirst = highA;
  let lowSecond = lowB;
  let highSecond = highB;
  if (signA === -1) {
    lowFirst = lowB;
    highFirst = highB;
    lowSecond = lowA;
    highSecond = highA;
  }
  let reminderLow = 0;
  let low = lowFirst - lowSecond;
  if (low < 0) {
    reminderLow = 1;
    low = low >>> 0;
  }
  out.data[0] = highFirst - highSecond - reminderLow;
  out.data[1] = low;
  return out;
}
function uniformArrayIntInternal(rng, out, rangeSize) {
  const maxIndex0 = rangeSize[0] + 1;
  out[0] = uniformIntInternal(rng, maxIndex0);
  out[1] = uniformIntInternal(rng, 4294967296);
  while (out[0] >= rangeSize[0] && (out[0] !== rangeSize[0] || out[1] >= rangeSize[1])) {
    out[0] = uniformIntInternal(rng, maxIndex0);
    out[1] = uniformIntInternal(rng, 4294967296);
  }
  return out;
}
var safeNumberMaxSafeInteger = Number.MAX_SAFE_INTEGER;
var sharedA = {
  sign: 1,
  data: [0, 0]
};
var sharedB = {
  sign: 1,
  data: [0, 0]
};
var sharedC = {
  sign: 1,
  data: [0, 0]
};
var sharedData = [0, 0];
function uniformLargeIntInternal(rng, from, to, rangeSize) {
  const rangeSizeArrayIntValue = rangeSize <= safeNumberMaxSafeInteger ? fromNumberToArrayInt64(sharedC, rangeSize) : substractArrayInt64(sharedC, fromNumberToArrayInt64(sharedA, to), fromNumberToArrayInt64(sharedB, from));
  if (rangeSizeArrayIntValue.data[1] === 4294967295) {
    rangeSizeArrayIntValue.data[0] += 1;
    rangeSizeArrayIntValue.data[1] = 0;
  } else rangeSizeArrayIntValue.data[1] += 1;
  uniformArrayIntInternal(rng, sharedData, rangeSizeArrayIntValue.data);
  return sharedData[0] * 4294967296 + sharedData[1] + from;
}
function uniformInt(rng, from, to) {
  const rangeSize = to - from;
  if (rangeSize <= 4294967295) return uniformIntInternal(rng, rangeSize + 1) + from;
  return uniformLargeIntInternal(rng, from, to, rangeSize);
}

// ../../dsh-experiment/token-opt/node_modules/.pnpm/pure-rand@8.4.2/node_modules/pure-rand/lib/esm/generator/mersenne.js
var N = 624;
var M = 397;
var A = 2567483615;
var F = 1812433253;
var U = 11;
var S = 7;
var B = 2636928640;
var T = 15;
var C = 4022730752;
var L = 18;
var MASK_LOWER = 2147483647;
var MASK_UPPER = 2147483648;
var JUMP_COEFS = "SUSgbA\\W`E[]KN2RUSo8XVU?HKBFRl11E\\KoWOg5B]XEWG;BE;1:oVK[`B^Z9Qd23^XTnhL>]Unda4f[X;_j9H5QD=cN<5H`3bW>9bk1mjoI2fK0obmAAINOV:>Mek_V9dd<hZ\\gC3?Fm7FEk07QH_3PLm^@?^i\\QMkgP<]oLHmFnlecg5F@7U^@4jhZ?WZS0k@GHehmM36:5^9;>Hmm`co>k:KOSkSbIINb1VFf>LXgP>GUAQTD>Ci>XMGkUflLlb?_FaFUk@?5N7i70@;1o68ah@I<HFH7R2^J:G][Gf962ITWID9GWK8ElD2G5=DcHcL]cA]P2n7A=[<bInM;IHDQnJMReRXDWbVldnGEIPij`E08Xdci3@0c:IBbD4:Nk]?lEN9j^;T`0blZX7eiWE8c`<ak7j05FZi>AjUDh?M1B?^??FAXKThf<aBOXZf7jXYGK>R<;NHk3S9YhM7STJ6`:MIE`S@7298X8W>PNK=@;lLX<i\\TXLL<W@X[X54H]in8M;;n?kkQbajgAMY=Tf9b;ZKf0QUB2FHYWfnfkDoU9YkcLd95T>lK6GM1YL\\lid:J>KYS=iJ]Y>QlF>?R5_[5QeYC=66;A32Ac>OHk_ne^0g>bK:g;KFPgbGUcPR_Z=TX3H9d03bKZ2IhEPKBo>LSGWd0iFdV8C<Y:<>T[O6lC\\blaZ>GoAYP4clf^j1IfnZJ]QeDe2X<HE[LJNWnaCg[P]Co^:IRbWPY?97UePBlZNNHY6LOBM8P>=h?Ye:_f_Sb9Ki5GDYBF4dWeMfdg^ccPllNWM7G1\\UMdoYeOOD5^e@foA22G?ADYo5:FVG[bWo96;>3kc_c1Ab30>30;1@4F8g2hY?DJ4[LOL;ZLLKo2]jo>[KMDUcR279N_kF=3WL@Dd620bMTdA\\U9k``ef2iD9JgJ8CZBHS>F^Uk;<laeaeHS<15OSeS`PcSSKBRBFY]aQ=EgUXGNg=?d56`KA@2BejY0^[_DCX`L=CGMT=BW^6S1i@2ATBVk>3_ocRA>2U:4GPQ6o>5jX2HIcV3S@On6KB<[SKB?FC_AAji9agbBFkAi\\;4I\\UJ]c36Ub@[;gQACVGY<V]SDJBUU]La\\_a@JdOO8gm2T0DJMa:8Hf7>E]noQ[1Kambn??QQ]S?1i0oMGOijb\\aGY6lQ^CJ?9bFle8<eH4UUjBINX;n8@VOA5ah^URV49B[A?ONHhHAC1J5;;h0SXYlG^0W=eJdHh^K4SGe=1HZLLam;D<Q3AOdbPcdX``82\\jo0En8jRVGC73WMCF9`d:0heS?80?C188cSn7H9<daZ]MgS4Pb^1HkA:1PU^5>^h_g[RQV@PnYBRI_]`B]Bh@Uk03eXGY`I16L76H28X`R>IROMeNVUdU[:lghLhPCQZ:4a<30YBZCYnXe[?;jc8gKI2QH2MjnWBm4nGCZW`aVU2a;P<AMI25mlW_Nm][2?b6o851X@lAm]YZ`bWRF1g<Ga:T]1NXH5Veja5P9S9>:aNg:Th1Y=5o78K>LQ8hW@5S?I83Lk5Xk;j5@I3o[d:4RjE^oS30:WP9gC\\i8aSI>QRE@4lP:7lDg8g2`Ql[2I8aBU\\BQ?B4_clL9Q]S;^e1Ob5[>3JER2`c7B=o]fPOWO<DGi;Niba1PoWPPE_Q3aX0OB0mZej\\f_M[J4Y6]1`h2MkF[GiW8Q^d3^_=<I1N2Q7]2<2j[iP7V3V821FaI]A`93bC^Z\\G=WJ;^Ih?B97_iIF@\\Dl<eK1je8SNTWo_=XFMZH<<JYLZ^YQMPgYOV45K_:]kSI8^XlO0]GY=VUfe_C_F6TOcoAlVUH:o=WhhT@K`2KFhe<3\\KXQ>W:M?S_4S5d@J^`[AGA7@3]DnGSCO`\\?E8HT75^d9\\:m\\m1egIfk8cd6bD9\\eU8\\n[Pb0Cgd^S0n9kGJHb]i5XodlKHc34Fhi9K>0U5WK`>7Ff2^KL=WC6:kc?e5C^a1T1:4:^S5flXlGNIj08AfO?Dh7T7dWO>E]NI9?ob7B7P_h[4TEP[EU;GllFTnSmg9:\\[N]<SAoKP_kPlG56A:I3T6EG8Hj=XnUE`KT5U@OQ?]7[N^MFN1_NU4KO_3::Le`8IL9[1Z1H1;V3SC\\N3]S@4U[F2mhT5dYM7[4Pg_Na0_8WTH0`bgceQS8]EG;XgD4Ib4iLTP@kE79Mn>AYRJA1U5^Blhgno:aHVYc03c3J0Vc9FjEV^M75Zfd8kVC9>iJDk`AJ[6f7DK2D^DL\\AX:6b5h31XH;RQB\\N<ZSM=J;6L[`UW^eOIFc1Y]6_dfedIe4ARh72mTXC0WND_IDHVCZRDE0eODARCEETQI5TPUQE=jEH5bS?LP[ai`F5ABRYDo2o\\@=]GT?_9;hc4Lm:\\SF9k1T<0E@fX9BG[]g0nY7k[Qmi@la8`PF0j6@Q?Ii7bLkXQ<lLHf]`:DCh@9JY5>hEVLTdhL\\b1EB0lLh<=WaO@F<;8g<d:@e:LA:cFIEdmQh7hNHfSRToW?8N4:Z1K;XEDRO;OIDh<UdVln?bjgL>?VE98[B\\K<BVjkG8LiSX;fb>jf?DUK00Aih<WY6QD6cEnHBZ8iN_fd<G8Ci`11RUW2QlW]IXV:m?;J0GXXHfGNQ>:D`=fLPbO?VOTEYLj^cNj5PM>jKB5HVjJ4U7lXaTQNL9<@\\1`m\\Ug@VQHd7>jW=ca0`miF7;N0F=GjoQ`RFchKMGTmn8cF@Oh4GGCm7m2`U9j93Tb>=kSERjE_J939F01I1;`<ijk_=_Vn=7RVAI6fnQI5KlF:C44bN<<8K=Z<2TP<1]5?<dB>^LA=ebloE2Y2:9lkh0\\<YKbHD97iE`<C5oj^1>X:??`H6BXF2hG1Q[dF0Q=>W=J?7C\\k1T?<;R44oW?1hY^G8Zm]ZKnfOf0eCFYo6?=D8?<`6HU5SXh1;=:23LmV_FSi;OJfV<^?GkIDPISeHg1LaGE:V3Y3K3H<QJfbY?=;ldZRhnhQT_mGXDLFXXhSONE6Do_0iNZagB:BPGOTH;VhHUTd6LhQm^[;dO]5Hlkg<R:F<Kn\\:I:EGojgWZ2X@SYO_dlH;G8S<>oEKabY`:oU;=JW7ig?S?EYb86b7n8ce\\]IRa]koiWY<RfO;5kUI;7lVeC?[@ZaXDiF04B8R]bg@>O<mQDoUcBLcf^f>m2kMBUloD>Ze@NN^Z11TM`inXYhE_I=kA`:ZF4d\\>`L@;ZP[`ENU5cL[BV6\\Z?Di76:jg3hE6oG6jFc8kP=[GS1;WSedYQW1:U4\\OF32GgmMC<AjO]872bdBb`bKAA?8j78b>T3VfcUB2m4J^CPRU;8dScI]LU]^bBYA5_3:Y0N5i^?200000";
var MersenneTwister = class MersenneTwister2 {
  constructor(states, index) {
    this.states = states;
    this.index = index;
  }
  clone() {
    return new MersenneTwister2(this.states.slice(), this.index);
  }
  next() {
    let y = this.states[this.index];
    y ^= y >>> U;
    y ^= y << S & B;
    y ^= y << T & C;
    y ^= y >>> L;
    this.index = twistedNext(this.states, this.index);
    return y;
  }
  getState() {
    return [this.index, ...this.states];
  }
  jump() {
    const originalStates = this.states.slice();
    const originalIndex = this.index;
    this.index = twistedNext(this.states, this.index);
    for (let i = 19932; i > 0; --i) {
      if (JUMP_COEFS.charCodeAt(i / 6 | 0) - 48 & 1 << i % 6) addState(this.states, this.index, originalStates, originalIndex);
      this.index = twistedNext(this.states, this.index);
    }
    addState(this.states, this.index, originalStates, originalIndex);
  }
};
function addState(mt, idx, originalMt, originalIdx) {
  let i = 0;
  if (originalIdx >= idx) {
    for (; i < N - originalIdx; i++) mt[i + idx] ^= originalMt[i + originalIdx];
    for (; i < N - idx; i++) mt[i + idx] ^= originalMt[i + originalIdx - N];
    for (; i < N; i++) mt[i + idx - N] ^= originalMt[i + originalIdx - N];
  } else {
    for (; i < N - idx; i++) mt[i + idx] ^= originalMt[i + originalIdx];
    for (; i < N - originalIdx; i++) mt[i + idx - N] ^= originalMt[i + originalIdx];
    for (; i < N; i++) mt[i + idx - N] ^= originalMt[i + originalIdx - N];
  }
}
function twistedNext(mt, idx) {
  if (idx < N - M) {
    const y = mt[idx] & MASK_UPPER | mt[idx + 1] & MASK_LOWER;
    mt[idx] = mt[idx + M] ^ y >>> 1 ^ -(y & 1) & A;
    return idx + 1;
  } else if (idx < N - 1) {
    const y = mt[idx] & MASK_UPPER | mt[idx + 1] & MASK_LOWER;
    mt[idx] = mt[idx + M - N] ^ y >>> 1 ^ -(y & 1) & A;
    return idx + 1;
  } else {
    const y = mt[idx] & MASK_UPPER | mt[0] & MASK_LOWER;
    mt[idx] = mt[M - 1] ^ y >>> 1 ^ -(y & 1) & A;
    return 0;
  }
}
function twist(mt) {
  for (let idx = 0; idx !== N; ++idx) twistedNext(mt, idx);
}
function mersenne(seed) {
  const out = [seed | 0];
  for (let idx = 1; idx !== N; ++idx) {
    const xored = out[idx - 1] ^ out[idx - 1] >>> 30;
    out.push(Math.imul(F, xored) + idx | 0);
  }
  twist(out);
  return new MersenneTwister(out, 0);
}

// shared/config.ts
function field(check, def) {
  return def.length === 0 ? { check } : { check, default: def[0] };
}
function reject(plugin, key, expected, value) {
  throw new Error(`${plugin}: ${key} must be ${expected}, got ${JSON.stringify(value)}`);
}
var absolutePath = () => field((plugin, key, value) => typeof value === "string" && value.startsWith("/") ? value : reject(plugin, key, "an absolute path", value), []);
var positiveInt = (...def) => field((plugin, key, value) => Number.isInteger(value) && value >= 1 ? value : reject(plugin, key, "a positive integer", value), def);
var nonNegativeInt = (...def) => field((plugin, key, value) => Number.isInteger(value) && value >= 0 ? value : reject(plugin, key, "a non-negative integer", value), def);
var fraction = (options, ...def) => field((plugin, key, value) => typeof value === "number" && value > 0 && (options.closed === true ? value <= 1 : value < 1) ? value : reject(plugin, key, options.closed === true ? "in (0, 1]" : "in (0, 1)", value), def);
function readConfig(plugin, raw, spec) {
  if (raw !== void 0 && (typeof raw !== "object" || raw === null || Array.isArray(raw))) throw new Error(`${plugin}: config must be an object, got ${JSON.stringify(raw)}`);
  const record = raw ?? {};
  const unknown = Object.keys(record).filter((key) => !Object.hasOwn(spec, key));
  if (unknown.length > 0) throw new Error(`${plugin}: unknown config keys ${JSON.stringify(unknown)}`);
  const config = {};
  for (const [key, entry] of Object.entries(spec)) {
    const value = record[key];
    config[key] = value === void 0 && "default" in entry ? entry.default : entry.check(plugin, key, value);
  }
  return config;
}

// shared/read-format.ts
var LINE_NUMBER_PREFIX = /^\d+: /;
var READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/;
function splitRead(text) {
  const envelope = READ_ENVELOPE.exec(text);
  if (envelope === null) return { head: "", lines: text.split("\n"), rest: [], tail: "", isRead: false };
  const [, head, body, tail] = envelope;
  const bodyLines = body.split("\n");
  let count = 0;
  while (count < bodyLines.length && LINE_NUMBER_PREFIX.test(bodyLines[count])) count++;
  return { head, lines: bodyLines.slice(0, count), rest: bodyLines.slice(count), tail, isRead: true };
}

// plugins/minhash-collapse/core.ts
function parseConfig(config) {
  const parsed = readConfig("minhash-collapse", config, {
    statsFile: absolutePath(),
    chunkLines: positiveInt(4),
    threshold: fraction({ closed: true }, 0.9),
    numHashes: positiveInt(64),
    rows: positiveInt(4),
    seed: nonNegativeInt(1)
  });
  if (parsed.numHashes % parsed.rows !== 0) throw new Error(`minhash-collapse: numHashes ${parsed.numHashes} must be a multiple of rows ${parsed.rows}`);
  return parsed;
}
var MARKER = /^\[(?:lines \d+-\d+|\d+ lines) (?:already shown earlier|nearly identical to earlier)/;
var MAX_VALUE = 2 ** 24;
var PRIME = 16777259;
function hashFunctions(count, seed) {
  const rng = mersenne(seed);
  return Array.from({ length: count }, () => ({ a: uniformInt(rng, 1, MAX_VALUE), b: uniformInt(rng, 0, MAX_VALUE), c: PRIME }));
}
function jaccard(a, b) {
  let shared = 0;
  for (const value of a) if (b.has(value)) shared++;
  return shared / (a.size + b.size - shared);
}
var MinHashCollapse = class {
  config;
  functions;
  bands;
  buckets = /* @__PURE__ */ new Map();
  exact = /* @__PURE__ */ new Set();
  constructor(config) {
    this.config = config;
    this.bands = config.numHashes / config.rows;
    this.functions = hashFunctions(config.numHashes, config.seed);
  }
  /** Collapse the near-duplicate chunks of a new tool result, remembering the chunks it keeps. */
  collapse(text) {
    const { head, lines, rest, tail } = splitRead(text);
    const { chunkLines } = this.config;
    const out = [];
    let chunks = 0;
    let collapsedChunks = 0;
    let pending = 0;
    const flush = () => {
      if (pending > 0) out.push(`[${pending} lines nearly identical to earlier output; differences omitted]`);
      pending = 0;
    };
    for (let start = 0; start + chunkLines <= lines.length; start += chunkLines) {
      const chunk = lines.slice(start, start + chunkLines);
      chunks++;
      if (this.isNearDuplicate(chunk)) {
        const marker = `[${pending + chunkLines} lines nearly identical to earlier output; differences omitted]`;
        if (marker.length < lines.slice(start - pending, start + chunkLines).join("\n").length) {
          pending += chunkLines;
          collapsedChunks++;
          continue;
        }
      }
      flush();
      out.push(...chunk);
    }
    flush();
    out.push(...lines.slice(chunks * chunkLines), ...rest);
    const result = collapsedChunks === 0 ? text : head + out.join("\n") + tail;
    return { text: result, newChars: result.length, chunks, collapsedChunks };
  }
  /** Whether `chunk` is a near duplicate of an earlier chunk; otherwise it is remembered. */
  isNearDuplicate(chunk) {
    if (chunk.some((line) => MARKER.test(line))) return false;
    const words = chunk.map((line) => line.replace(LINE_NUMBER_PREFIX, "")).join(" ").split(/\s+/).filter((word) => word !== "");
    const key = words.join(" ");
    if (this.exact.has(key)) return false;
    const hashes = /* @__PURE__ */ new Set();
    for (let i = 0; i + 3 <= words.length; i++) {
      hashes.add(createHash("sha1").update(words.slice(i, i + 3).join(" ")).digest().readUInt32BE(0) % MAX_VALUE);
    }
    if (hashes.size === 0) return false;
    const signature = new import_bloom_filters.MinHash(this.config.numHashes, this.functions);
    signature.bulkLoad([...hashes]);
    const keys = this.bandKeys(signature);
    const checked = /* @__PURE__ */ new Set();
    for (const bandKey of keys) {
      for (const stored2 of this.buckets.get(bandKey) ?? []) {
        if (checked.has(stored2)) continue;
        checked.add(stored2);
        if (jaccard(hashes, stored2.shingles) >= this.config.threshold) return true;
      }
    }
    const stored = { signature, shingles: hashes };
    for (const bandKey of keys) {
      const bucket = this.buckets.get(bandKey);
      if (bucket === void 0) this.buckets.set(bandKey, [stored]);
      else bucket.push(stored);
    }
    this.exact.add(key);
    return false;
  }
  bandKeys(signature) {
    const { rows } = this.config;
    return Array.from({ length: this.bands }, (_, band) => `${band}:${signature._signature.slice(band * rows, (band + 1) * rows).join(",")}`);
  }
};

// plugins/minhash-collapse/index.ts
var name = "token-opt-minhash-collapse";
var inject = ["tools", "agents"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("minhash-collapse", config.statsFile);
  const stateOf = perSession("minhash-collapse", () => new MinHashCollapse(config));
  const postExecute = async (exec, result, next) => {
    const decision = await next();
    if (!isModelFacing(exec, result, decision)) return decision;
    const text = resultText(result, decision);
    if (text === void 0) return decision;
    const start = performance.now();
    const collapsed = stateOf(exec).collapse(text);
    const micros = Math.round((performance.now() - start) * 1e3);
    stat({
      event: collapsed.collapsedChunks === 0 ? "kept" : "collapsed",
      callId: exec.callId,
      tool: exec.name,
      chars: text.length,
      newChars: collapsed.newChars,
      chunks: collapsed.chunks,
      collapsedChunks: collapsed.collapsedChunks,
      micros
    });
    return collapsed.collapsedChunks === 0 ? decision : withText(decision, collapsed.text);
  };
  ctx.once("agent/pre-step", async (_step, next) => {
    ctx.on("tools/post-execute", postExecute, { prepend: true });
    return next();
  });
}
export {
  apply,
  inject,
  name
};
/*! Bundled license information:

reflect-metadata/Reflect.js:
  (*! *****************************************************************************
  Copyright (C) Microsoft. All rights reserved.
  Licensed under the Apache License, Version 2.0 (the "License"); you may not use
  this file except in compliance with the License. You may obtain a copy of the
  License at http://www.apache.org/licenses/LICENSE-2.0
  
  THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
  KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
  WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
  MERCHANTABLITY OR NON-INFRINGEMENT.
  
  See the Apache Version 2.0 License for specific language governing permissions
  and limitations under the License.
  ***************************************************************************** *)

long/umd/index.js:
  (**
   * @license
   * Copyright 2009 The Closure Library Authors
   * Copyright 2020 Daniel Wirtz / The long.js Authors.
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *     http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *
   * SPDX-License-Identifier: Apache-2.0
   *)
*/
