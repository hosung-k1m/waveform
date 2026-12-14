// plugins/tool-select/index.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute } from "node:path";

// plugins/tool-allowlist/core.ts
var SECTION_TOOLS = {
  "tool:jobs": ["job_list", "job_output", "job_kill"],
  "tool:goal": ["create_goal", "update_goal", "get_goal"],
  "tool:web_fetch": ["web_fetch"],
  "tool:web_search": ["web_search"],
  "tool:grep": ["grep"],
  "tool:glob": ["glob"],
  "tool:read": ["read"],
  "tool:write": ["write"],
  "tool:edit": ["edit"],
  "tool:bash": ["bash"]
};
function sectionsToDrop(registered, offered) {
  return Object.entries(SECTION_TOOLS).filter(([, tools]) => tools.some((tool) => registered.has(tool)) && !tools.some((tool) => offered.has(tool))).map(([section]) => section);
}

// plugins/tool-select/core.ts
import { createHash } from "node:crypto";
import { performance as performance2 } from "node:perf_hooks";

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

// plugins/tool-select/core.ts
function tokenize(text) {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length > 1);
}
function toolDocument(tool) {
  return tokenize([tool.name, tool.description, ...tool.parameterNames].join(" "));
}
function featureHash(token, dim) {
  const digest = createHash("md5").update(token).digest();
  return { slot: digest.readUInt32LE(0) % dim, sign: ((digest[4] ?? 0) & 1) === 0 ? 1 : -1 };
}
function embed(tokens, idf, dim) {
  const counts = /* @__PURE__ */ new Map();
  for (const token of tokens) if (idf.has(token)) counts.set(token, (counts.get(token) ?? 0) + 1);
  const vector = /* @__PURE__ */ new Map();
  for (const [token, count] of counts) {
    const { slot, sign } = featureHash(token, dim);
    vector.set(slot, (vector.get(slot) ?? 0) + sign * (1 + Math.log(count)) * idf.get(token));
  }
  let sum = 0;
  for (const value of vector.values()) sum += value * value;
  return { vector, norm: Math.sqrt(sum) };
}
function cosine(a, b) {
  if (a.norm === 0 || b.norm === 0) return 0;
  const [small, large] = a.vector.size <= b.vector.size ? [a.vector, b.vector] : [b.vector, a.vector];
  let dot = 0;
  for (const [slot, value] of small) dot += value * (large.get(slot) ?? 0);
  return dot / (a.norm * b.norm);
}
function makePlanes(config) {
  const rng = mersenne(config.seed);
  return Array.from({ length: config.tables }, () => Array.from({ length: config.bits }, () => {
    const plane = new Int8Array(config.dim);
    for (let slot = 0; slot < config.dim; slot++) plane[slot] = uniformInt(rng, 0, 1) === 0 ? -1 : 1;
    return plane;
  }));
}
function signature(embedded, planes) {
  let bits = 0;
  planes.forEach((plane, bit) => {
    let dot = 0;
    for (const [slot, value] of embedded.vector) dot += value * (plane[slot] ?? 0);
    if (dot > 0) bits |= 1 << bit;
  });
  return bits;
}
function validateConfig(config) {
  if (config.search !== "lsh" && config.search !== "exhaustive") throw new Error(`tool-select: search must be 'lsh' or 'exhaustive', got ${JSON.stringify(config.search)}`);
  for (const key of ["k", "dim", "bits", "tables", "seed"]) {
    if (!Number.isInteger(config[key]) || config[key] < (key === "seed" ? 0 : 1)) throw new Error(`tool-select: ${key} must be a positive integer, got ${String(config[key])}`);
  }
  if (config.bits > 30) throw new Error(`tool-select: bits must be at most 30, got ${config.bits}`);
  if (!Array.isArray(config.alwaysInclude) || config.alwaysInclude.some((name2) => typeof name2 !== "string")) throw new Error("tool-select: alwaysInclude must be a list of tool names");
}
function buildIndex(tools, config) {
  validateConfig(config);
  const unknown = config.alwaysInclude.filter((name2) => !tools.some((tool) => tool.name === name2));
  if (unknown.length > 0) throw new Error(`tool-select: alwaysInclude names unknown tools ${unknown.join(", ")}; known: ${tools.map((tool) => tool.name).join(", ")}`);
  const documents = tools.map(toolDocument);
  const df = /* @__PURE__ */ new Map();
  for (const document of documents) for (const token of new Set(document)) df.set(token, (df.get(token) ?? 0) + 1);
  const idf = new Map([...df].map(([token, count]) => [token, Math.log((tools.length + 1) / (count + 1)) + 1]));
  const embedded = documents.map((document) => embed(document, idf, config.dim));
  const planes = makePlanes(config);
  const buckets = planes.map((tablePlanes) => {
    const table = /* @__PURE__ */ new Map();
    embedded.forEach((tool, index) => {
      const key = signature(tool, tablePlanes);
      table.set(key, [...table.get(key) ?? [], index]);
    });
    return table;
  });
  return { tools, embedded, idf, planes, buckets, config };
}
function rank(index, query, candidates) {
  return [...candidates].map((position) => ({ position, score: cosine(query, index.embedded[position]) })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score || a.position - b.position).map((entry) => entry.position);
}
function exhaustiveTop(index, query, k, skip) {
  const all = index.tools.map((_, position) => position).filter((position) => !skip.has(index.tools[position].name));
  return rank(index, query, all).slice(0, k);
}
function lshTop(index, query, k, skip) {
  const candidates = /* @__PURE__ */ new Set();
  index.planes.forEach((planes, table) => {
    for (const position of index.buckets[table].get(signature(query, planes)) ?? []) candidates.add(position);
  });
  return rank(index, query, [...candidates].filter((position) => !skip.has(index.tools[position].name))).slice(0, k);
}
function search(index, texts, k) {
  const query = embed(tokenize(texts.join(" ")), index.idf, index.config.dim);
  return exhaustiveTop(index, query, k, /* @__PURE__ */ new Set()).map((position) => index.tools[position].name);
}
function select(index, texts) {
  const { config } = index;
  const start = performance2.now();
  const query = embed(tokenize(texts.join(" ")), index.idf, config.dim);
  const always = new Set(config.alwaysInclude);
  const exhaustive = exhaustiveTop(index, query, config.k, always);
  const chosen = config.search === "lsh" ? lshTop(index, query, config.k, always) : exhaustive;
  const offered = /* @__PURE__ */ new Set([...always, ...chosen.map((position) => index.tools[position].name)]);
  const micros = Math.round((performance2.now() - start) * 1e3);
  const omittedTools = index.tools.filter((tool) => !offered.has(tool.name));
  const recall = config.search === "lsh" ? exhaustive.length === 0 ? 1 : chosen.filter((position) => exhaustive.includes(position)).length / exhaustive.length : void 0;
  return {
    mode: config.search,
    offered: index.tools.filter((tool) => offered.has(tool.name)).map((tool) => tool.name),
    omitted: omittedTools.map((tool) => tool.name),
    total: index.tools.length,
    droppedChars: omittedTools.reduce((sum, tool) => sum + tool.chars, 0),
    micros,
    ...recall === void 0 ? {} : { recall }
  };
}
var ToolSelection = class {
  index;
  offered;
  constructor(index, initial) {
    this.index = index;
    this.offered = new Set(initial.offered);
  }
  get offeredNames() {
    return this.index.tools.map((tool) => tool.name).filter((name2) => this.offered.has(name2));
  }
  get omittedNames() {
    return this.index.tools.map((tool) => tool.name).filter((name2) => !this.offered.has(name2));
  }
  isOmitted(name2) {
    return this.index.tools.some((tool) => tool.name === name2) && !this.offered.has(name2);
  }
  /** Re-enable tools by exact names and/or a query; unknown names fail. Returns the newly enabled names. */
  enable(input) {
    const known = new Set(this.index.tools.map((tool) => tool.name));
    const unknown = (input.names ?? []).filter((name2) => !known.has(name2));
    if (unknown.length > 0) throw new Error(`find_tools: unknown tool ${unknown.join(", ")}; omitted tools: ${this.omittedNames.join(", ") || "(none)"}`);
    const wanted = [...input.names ?? [], ...input.query === void 0 ? [] : search(this.index, [input.query], this.index.config.k)];
    if (wanted.length === 0) throw new Error(`find_tools: pass names or a query; omitted tools: ${this.omittedNames.join(", ") || "(none)"}`);
    const added = [...new Set(wanted)].filter((name2) => !this.offered.has(name2));
    for (const name2 of added) this.offered.add(name2);
    return added;
  }
};
function findToolsDescription(omitted) {
  return omitted.length === 0 ? "Enable omitted tools. None are omitted now." : `Some tools are not offered. Omitted: ${omitted.join(", ")}. Call find_tools with names and/or a query to enable them from your next step.`;
}

// plugins/tool-select/index.ts
var name = "token-opt-tool-select";
var inject = ["tools", "systemPrompt"];
var FIND_TOOLS = "find_tools";
var DEFAULTS = { search: "lsh", k: 3, alwaysInclude: ["bash", "skill", "read", "write"], dim: 512, bits: 3, tables: 16, seed: 1 };
function apply(ctx, config) {
  if (typeof config?.statsFile !== "string" || !isAbsolute(config.statsFile)) throw new Error(`tool-select: statsFile must be an absolute path, got ${JSON.stringify(config?.statsFile)}`);
  const { statsFile, ...overrides } = config;
  const settings = { ...DEFAULTS, ...overrides };
  validateConfig(settings);
  mkdirSync(dirname(statsFile), { recursive: true });
  const stat = (record) => appendFileSync(statsFile, `${JSON.stringify({ plugin: "tool-select", ...record })}
`);
  const states = /* @__PURE__ */ new WeakMap();
  let findToolsRegistered = false;
  const restrictOmitted = (agent, state) => {
    state.lift();
    const omitted = [...state.selection.omittedNames];
    state.lift = omitted.length === 0 ? () => {
    } : agent.ctx.tools.restrict({ deny: omitted });
  };
  const findTools = (agent, omittedAtStart) => ({
    name: FIND_TOOLS,
    description: findToolsDescription(omittedAtStart),
    parameters: {
      type: "object",
      properties: {
        names: { type: "array", items: { type: "string" }, description: "Exact names of omitted tools to enable." },
        query: { type: "string", description: "A short description of what you need to do; the best matching omitted tools are enabled." }
      },
      additionalProperties: false
    },
    output: { schema: { type: "string" }, render: (_args, value) => [{ type: "text", text: String(value) }] },
    execute: (args) => {
      const state = states.get(agent) ?? (() => {
        throw new Error("find_tools: no tool selection has been made for this agent");
      })();
      const { names, query } = args;
      const start = performance.now();
      const added = state.selection.enable({ ...names === void 0 ? {} : { names }, ...query === void 0 ? {} : { query } });
      restrictOmitted(agent, state);
      stat({ event: "find", names: names ?? [], query: query ?? null, enabled: added, micros: Math.round((performance.now() - start) * 1e3) });
      return Promise.resolve(added.length === 0 ? "Nothing new to enable: those tools are already available." : `Enabled ${added.join(", ")}. They are available from your next step.`);
    }
  });
  ctx.on("agent/inbox/inserted", ({ agent, message }) => {
    if (states.has(agent)) return;
    const texts = message.content.flatMap((block) => block.type === "text" ? [block.text] : []);
    const catalog = ctx.tools.schemas(agent).filter((schema) => ctx.tools.executable(schema.name, agent) !== void 0).map((schema) => ({
      name: schema.name,
      description: schema.description,
      parameterNames: Object.keys(schema.parameters.properties ?? {}),
      chars: JSON.stringify(schema).length
    }));
    const index = buildIndex(catalog, settings);
    const selected = select(index, texts);
    const state = { selection: new ToolSelection(index, selected), lift: () => {
    }, lastDroppedKey: "" };
    states.set(agent, state);
    restrictOmitted(agent, state);
    if (selected.omitted.length > 0 && !findToolsRegistered) {
      findToolsRegistered = true;
      ctx.tools.register(findTools(agent, selected.omitted));
    }
    stat({
      event: "select",
      mode: selected.mode,
      offered: selected.offered.length,
      total: selected.total,
      offeredNames: selected.offered,
      droppedChars: selected.droppedChars,
      micros: selected.micros,
      ...selected.recall === void 0 ? {} : { recall: selected.recall }
    });
  });
  ctx.on("tools/pre-execute", (exec, next) => {
    const state = exec.agent === void 0 ? void 0 : states.get(exec.agent);
    if (state === void 0 || !state.selection.isOmitted(exec.name)) return next();
    stat({ event: "blocked", tool: exec.name });
    return Promise.resolve({ kind: "deny", reason: `tool "${exec.name}" is not offered in this session. Call find_tools with {"names": ["${exec.name}"]} to enable it, then call it from your next step.` });
  });
  ctx.on("system-prompt/assemble", async (_assembly, { agent }, next) => {
    const assembly = await next();
    const state = agent === void 0 ? void 0 : states.get(agent);
    if (agent === void 0 || state === void 0) return assembly;
    const registered = new Set(state.selection.index.tools.map((tool) => tool.name));
    const drop = new Set(sectionsToDrop(registered, new Set(state.selection.offeredNames)));
    const dropped = assembly.sections.filter((section) => drop.has(section.name));
    const key = dropped.map((section) => section.name).join(",");
    if (key !== state.lastDroppedKey) {
      state.lastDroppedKey = key;
      stat({ event: "sections", dropped: dropped.map((section) => section.name), droppedChars: dropped.reduce((sum, section) => sum + section.text.length, 0) });
    }
    return { ...assembly, sections: assembly.sections.filter((section) => !drop.has(section.name)) };
  });
}
export {
  apply,
  inject,
  name
};
