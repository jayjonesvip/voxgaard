import { validSagaStats } from "./sagas.js";
import { validDeeds, earnedPreviousTitle } from "./deeds.js";
import { validGifts } from "./gifts.mjs";
import {
  emptyCargo, validCargo, dropLimits, paymentSeconds, catchInterval, maxCatch,
} from "./economy.mjs";
import { freshGear, validGear, dropIds, recipes } from "./treasures.mjs";
import { dayAt, savedOffset, daySeconds } from "./calendar.mjs";
import {
  x0,
  z0,
  size,
  depth,
  forgeX,
  forgeZ,
  vikingGround,
  inYard,
} from "./wilds.mjs";
import { shieldX, shieldZ, shieldCapacity } from "./shields.js";
import { forgeDuration } from "./forge.js";
import {atPub,pubX,pubZ} from "./wilds.mjs";
import { trollHealth } from "./trolls.js";
import { legacyCredit, levelForXP, maxHealth, rankAt } from "./progression.mjs";

import {
  crateSites, repairIndex, repairCount,
  crateWidth,
  towns,
  leatherX,
  leatherZ,
} from "./layout.mjs";
import { ranges } from "./wildlife.js";
import { dens, pestDelay } from "./pests.js";
import { emptyHome, validHome, upgradeHome, yard } from "./homestead";
import { inBarrows, graveX, graveZ } from "./layout.mjs";
export const layoutVersion = 13;
export const maxDrops = 64;
const key = "frostholm.watch.v1";
export const actorFields = [
  "x",
  "z",
  "homeX",
  "homeZ",
  "size",
  "life",
  "wait",
  "wind",
  "attackYaw",
  "recovery",
  "hit",
  "stagger",
  "side",
  "returnAt",
];
export const actorFlags = ["awake", "followUp", "helped", "withdraw", "siege"];

export function captureActor(a) {
  const item = { id: a.id, level: a.rank?.level ?? 0 };
  for (const k of actorFields) item[k] = a[k];
  item.life = Math.max(0, item.life);
  if (a.friend) item.personalTrust = a.personalTrust ?? 100;
  if (a.friend && a.fright > 0) {
    item.fright = a.fright;
    item.escapeHeading = a.heading;
  }
  for (const k of actorFlags) item[k] = !!a[k];
  return item;
}

// Check both local and imported files before touching the live world.
export function readSave(raw, actors, can, canRestore = can, originalActors) {
  if (!raw || raw.length > 125000) return null;
  const num = (v, lo = 0, hi = 1e10) =>
    Number.isFinite(v) && v >= lo && v <= hi;
  const int = (v, lo, hi) => Number.isInteger(v) && num(v, lo, hi);
  const town = (i) => int(i, 0, 3);
  try {
    const s = JSON.parse(raw);
    if (
      s.met !== undefined &&
      (!Array.isArray(s.met) ||
        s.met.length > 64 ||
        !s.met.every(
          (name) => typeof name === "string" && /^[A-Z][a-z]{2,19}$/.test(name),
        ) ||
        new Set(s.met).size !== s.met.length)
    )
      return null;
    const p = s.passage;
    // Livvox used to be the mourner's name. Carry her introduction over.
    if(p?.liv===undefined&&s.met?.includes("Livvox"))
      s.met=[...new Set(s.met.map(n=>n==="Livvox"?"Eirvox":n))];
    if (p !== undefined) {
      if (
        p?.people !== undefined &&
        (!Array.isArray(p.people) ||
          ![18,43].includes(p.people.length) ||
          p.people.some(
            (a) =>
              !Array.isArray(a) ||
              a.length !== 5 ||
              !num(a[0], 146, 302) ||
              !num(a[1], -84, 84) ||
              !int(a[2], 0, 1e6) ||
              !num(a[3], 0, 15) ||
              !num(a[4], 0, 5),
          ))
      )
        return null;
      const list = (a, n, lo, hi) =>
        Array.isArray(a) && a.length === n && a.every((v) => int(v, lo, hi));
      if (
        !p ||
        !["island", "back", "slain", "food"].every(
          (k) => typeof p[k] === "boolean",
        ) ||
        (p.introduced !== undefined && typeof p.introduced !== "boolean") ||
        (p.resent !== undefined && !int(p.resent, 0, 100)) ||
        (p.flight !== undefined && !num(p.flight, 0, 6)) ||
        !num(p.ride, 0, 20) ||
        (p.payment !== undefined && !num(p.payment, 0, paymentSeconds)) ||
        (p.tipped !== undefined && !int(p.tipped, -1, 1e10)) ||
        (p.fished !== undefined && !num(p.fished, 0, catchInterval * maxCatch)) ||
        !num(p.x, 146, 302) ||
        !num(p.z, -84, 84) ||
        !list(p.trust, 2, 0, 100) ||
        !list(p.grudge, 2, 0, 1e10) ||
        !list(p.gift, 2, -1, 1e10) ||
        !int(p.taken, 0, 31) ||
        !int(p.boss, 0, 1e6) ||
        (p.liv!==undefined&&(!int(p.liv,0,3)||!int(p.herbs,-1,1e10)||
         !num(p.climb,0,104)||typeof p.unlocked!=="boolean"||
         (p.key!==null&&p.key!==true&&(!Array.isArray(p.key)||p.key.length!==2||!num(p.key[0],146,302)||!num(p.key[1],-84,84))))) ||
        !Array.isArray(p.respawn) ||
        p.respawn.length !== 5 ||
        !p.respawn.every((v) => num(v))
      )
        return null;
    }
    if (!int(s.level, 1, 100000) || !int(s.xp)) return null;
    if (s.xpCredit === undefined || !(s.layout >= 7))
      s.xpCredit = legacyCredit(s.level, s.xp);
    if (!int(s.xpCredit, 0, Number.MAX_SAFE_INTEGER - s.xp)) return null;
    if (s.gifts !== undefined && !validGifts(s.gifts)) return null;
    if (s.cargo === undefined) s.cargo = emptyCargo();
    if (!validCargo(s.cargo)) return null;
    if (s.gathered !== undefined) {
      const g = s.gathered;
      if (
        !g ||
        !int(g.day) ||
        !Array.isArray(g.used) ||
        g.used.length > 48 ||
        !g.used.every((id) => int(id, 0, 47)) ||
        new Set(g.used).size !== g.used.length
      )
        return null;
    }
    if (s.homestead === undefined) s.homestead = emptyHome();
    if (Array.isArray(s.homestead?.stock) && s.homestead.stock.length === 4)
      s.homestead.stock.push(...Object.values(emptyCargo()));
    if (earnedPreviousTitle(s))
      s.legacyLegend = true;
    upgradeHome(s.homestead);
    if (!validHome(s.homestead)) return null;
    if (s.fish === undefined) s.fish = 0;
    if (s.takenFish === undefined) s.takenFish = 0;
    if (!int(s.fish) || !int(s.takenFish, 0, 63)) return null;
    // Elders are appended after the original island roster, never inserted.
    if (
      Array.isArray(s.actors) &&
      ((s.actors.length === 20 && !s.watch) ||
        (s.actors.length === 24 && (s.layout === undefined || s.layout <= 8)) ||
        (s.actors.length === 26 &&
          (s.layout === undefined || s.layout <= 9))) &&
      actors.length === 27
    ) {
      const roster = originalActors ?? actors.map(captureActor);
      s.actors.push(...roster.slice(s.actors.length).map((a) => ({ ...a })));
    }
    if (s.brokenCrates === undefined) {
      // Old saves can have characters standing where a roadside crate now sits.
      // Omit only those boxes, without displacing characters or granting loot.
      s.brokenCrates = 0;
      if (!Array.isArray(s.actors) || s.actors.length > actors.length)
        return null;
      for (const { x, z, bit } of crateSites) {
        const reach = crateWidth / 2 + 0.3;
        const covers = (a, b) =>
          Math.abs(x - a) < reach && Math.abs(z - b) < reach;
        if (
          covers(s.x, s.z) ||
          s.actors.some((a) => covers(a.x, a.z) || covers(a.homeX, a.homeZ))
        )
          s.brokenCrates |= bit;
      }
    }
    if (!int(s.brokenCrates, 0, 2 ** crateSites.length - 1)) return null;
    // Old saves can contain a player, NPC or drop on a new Southwatch crate.
    if(s.village?.repairs?.length!==repairCount){
      for(const c of crateSites.filter(c=>c.town===4)){
        const overlaps=p=>p&&Math.abs(p.x-c.x)<.65&&Math.abs(p.z-c.z)<.65;
        if(overlaps(s)||overlaps(s.troll)||(Array.isArray(s.actors)&&s.actors.some(overlaps))||(Array.isArray(s.drops)&&s.drops.some(overlaps)))s.brokenCrates|=c.bit;
      }
    }
    if(s.repairedCrates===undefined)s.repairedCrates=0;
    if(!int(s.repairedCrates,0,2**crateSites.length-1))return null;
    // Validate against the world in the file, even when another game is open.
    const position = (x, z) =>
      num(x, x0, x0 + size - 1) &&
      num(z, z0, z0 + depth - 1) &&
      can(x, z, 0, s.brokenCrates);
    if(s.mourner!==undefined && (!s.mourner || !int(s.mourner.resentment,0,100) || !num(s.mourner.flight,0,6)))return null;
    if((s.layout===undefined||s.layout<13)&&Array.isArray(s.drops)&&s.drops.length<=maxDrops){
 for(const d of [...s.drops,s.troll]) if(d&&atPub(d.x,d.z)&&!position(d.x,d.z)){d.x=pubX;d.z=pubZ+4}
 }
 // Lift old drops and sleeping trolls clear of the new standing stones.
    if((s.layout===undefined || s.layout<12) && Array.isArray(s.drops) && s.drops.length<=maxDrops){
      for(const d of [...s.drops,s.troll]){
        if(d&&num(d.x,x0,64)&&num(d.z,z0,136)&&inBarrows(d.x,d.z)&&!position(d.x,d.z)){
          d.x=graveX;d.z=graveZ+2;
        }
      }
    }
    // Pending drops belong to the world, never to the pack as well.
    // Older kill totals also include the one Draugr on Skarvik.
    const defeatedViking = s.kills > Number(!!s.passage?.slain);
    if (s.charms === undefined)
      s.charms = { ...freshGear(), viking: defeatedViking };
    else if (
      s.charms &&
      typeof s.charms === "object" &&
      s.charms.viking === undefined
    )
      s.charms.viking = defeatedViking;
    if (
      !validGear(s.charms) ||
      s.charms.owned.includes("crown") !== (s.blade === 4) ||
      s.charms.edge > s.elapsedDay + daySeconds + 0.01
    )
      return null;
    if (s.drops === undefined) s.drops = [];
    // Older saves may have a pending drop or a troll under a new wall.
    if (
      (s.layout === undefined || s.layout < 11) &&
      Array.isArray(s.drops) &&
      s.drops.length <= maxDrops
    )
      for (const item of [...s.drops, s.troll])
        if (
          item &&
          num(item.x) &&
          num(item.z) &&
          (yard(item.x, item.z) ||
            Math.hypot(item.x - 8.05, item.z - 6.9) < 0.55) &&
          !position(item.x, item.z)
        ) {
          item.x = 5.5;
          item.z = 10;
        }
    if (
      !Array.isArray(s.drops) ||
      s.drops.length > maxDrops ||
      !s.drops.every(
        (d) =>
          d &&
          (Object.hasOwn(dropLimits, d.kind) || dropIds.includes(d.kind)) &&
          int(d.count, 1, dropLimits[d.kind] ?? 1) &&
          (position(d.x, d.z) || (num(d.x, 146, 301) && num(d.z, -84, 83))),
      )
    )
      return null;
    if (s.installPack !== undefined && typeof s.installPack !== "boolean")
      return null;
    if (s.mailRings === undefined) s.mailRings = false;
    if (typeof s.mailRings !== "boolean" || (s.mailRings && s.armor !== 2))
      return null;
    const special = s.relicWork;
    if (
      special != null &&
      (typeof special !== "string" ||
        !Object.hasOwn(recipes, special) ||
        !s.charms.owned.includes(special) ||
        s.forging == null ||
        s.armorWork != null ||
        s.shieldRepair ||
        !!s.shieldWork !== (special === "bone") ||
        (special === "hide" && !s.armor) ||
        (special === "bone" && s.trust < 50))
    )
      return null;
    if (
      s.armorWork != null &&
      (s.shieldWork ||
        s.forging == null ||
        !(s.armorWork === "leather"
          ? s.armor < 2 || s.mailRings
          : s.armorWork === "rings" && s.armor === 2 && !s.mailRings))
    )
      return null;
    if (s.shieldTier === undefined) s.shieldTier = 1;
    if (s.shieldWork === undefined) s.shieldWork = false;
    if (s.shieldRepair === undefined) s.shieldRepair = false;
    if (s.shieldPoints === undefined)
      s.shieldPoints = shieldCapacity[s.shieldTier];
    if (
      !int(s.shieldTier, 1, 3) ||
      !int(s.shieldPoints, 0, shieldCapacity[s.shieldTier]) ||
      typeof s.shieldRepair !== "boolean" ||
      (s.shieldRepair &&
        (!s.shieldWork || s.shieldPoints === shieldCapacity[s.shieldTier])) ||
      typeof s.shieldWork !== "boolean" ||
      (s.shieldWork && s.forging == null)
    )
      return null;
    if (
      s.forging != null &&
      (!num(s.forging, 0, forgeDuration) ||
        (!special &&
          !s.shieldRepair &&
          (s.armorWork ? s.armor : s.shieldWork ? s.shieldTier : s.blade) >=
            3) ||
        !s.hp ||
        s.passage?.ride ||
        s.passage?.island ||
        (s.armorWork === "leather" || special === "hide"
          ? Math.hypot(s.x - leatherX, s.z - leatherZ) > 3.3
          : s.shieldWork
            ? Math.hypot(s.x - shieldX, s.z - shieldZ) > 3.3
            : !inYard(s.x, s.z)))
    )
      return null;
    const pub=s.pub;
    if(pub!==undefined&&(!pub||!int(pub.day,-1,dayAt(s.elapsedDay,savedOffset(s)))||
      typeof pub.paid!=="boolean"||typeof pub.angry!=="boolean"||
      !num(pub.buff,0,s.elapsedDay+60.01)||!Array.isArray(pub.life)||pub.life.length!==3||
      !pub.life.every(v=>int(v,0,64))||
      (pub.positions!==null&&(!Array.isArray(pub.positions)||pub.positions.length!==3||
        !pub.positions.every(p=>Array.isArray(p)&&p.length===2&&position(p[0],p[1])&&Math.hypot(p[0]-pubX,p[1]-pubZ)<17.1)))))return null;
    const giant = s.troll;
    if (
      giant !== undefined &&
      ((giant?.health===undefined?!num(giant?.delay,0,s.elapsedDay+45.01):
 (!int(giant.health,0,trollHealth())||giant.delay!==undefined||
 (giant.life!==undefined&&(giant.level!==20||giant.life!==giant.health)))) ||
        (giant.life !== undefined &&
          (!int(giant.level, 3, Math.max(20,s.level + 4)) ||
            !int(giant.life, 1, trollHealth(giant.level)) ||
            !position(giant.x, giant.z) ||
            !num(giant.facing, -4, 4) ||
            !num(giant.wind, 0, 0.66) ||
            !num(giant.wait, 0, 0.98))))
    )
      return null;
    if (
      s.version === 1 &&
      (s.layout === undefined ||
        s.layout === 2 ||
        s.layout === 3 ||
        s.layout === 4 ||
        s.layout === 5 ||
        s.layout === 6 ||
        s.layout === 7 ||
        s.layout === 8 ||
        s.layout === 9 ||
        s.layout === 10 || s.layout === 11 || s.layout===12) &&
      Array.isArray(s.actors) &&
      (s.actors.length === actors.length || s.actors.length === 17)
    ) {
      if (s.actors.length === 17) {
        const roster = originalActors ?? actors.map(captureActor);
        s.actors.push(...roster.slice(17).map((a) => ({ ...a })));
      }
      // Preserve crate state when moving a character clear of a new camp or ruin. Use the saved crate
      // mask and leave the bridge, pest clocks and valid positions alone.
      const free =
        s.layout >= 4 ? (x, z, w) => can(x, z, w, s.brokenCrates) : canRestore;
      // Move only obstructed characters, starting with the closest clear spot.
      function clearPosition(p, kx, kz) {
        const valid = (x, z, w) =>
          (p.id !== -1 || vikingGround(x, z)) && free(x, z, w);
        const u = p[kx],
          v = p[kz];
        if(s.layout>=11&&!atPub(u,v)&&(s.layout===12||!inBarrows(u,v)))return;
        if (
          !num(u, x0, x0 + size - 1) ||
          !num(v, z0, z0 + depth - 1) ||
          valid(u, v, 0.3)
        )
          return;
        for (let radius = 0.5; radius <= 32; radius += 0.5)
          for (let i = 0; i < 48; i++) {
            const x = u + Math.cos((i * Math.PI) / 24) * radius,
              z = v + Math.sin((i * Math.PI) / 24) * radius;
            if (valid(x, z, 0.42)) {
              p[kx] = x;
              p[kz] = z;
              return;
            }
          }
      }
      clearPosition(s, "x", "z");
      for (const a of s.actors) {
        clearPosition(a, "x", "z");
        clearPosition(a, "homeX", "homeZ");
      }
      // Move only the former joiner. Keep his personal trust and the player's progress.
      const smith = s.actors.find((a) => a.id === 7);
      if (smith && !(s.layout >= 8))
        Object.assign(smith, {
          x: forgeX,
          z: forgeZ + 1,
          homeX: forgeX,
          homeZ: forgeZ + 1,
        });
      if (!(s.layout >= 4)) s.pests = dens.map(() => 0);
      s.layout = layoutVersion;
    }
    if (
      !validDeeds(s.deeds) ||
      !validSagaStats(s) ||
 (s.legacyLegend!==undefined&&typeof s.legacyLegend!=="boolean") ||
      s.version !== 1 ||
      s.layout !== layoutVersion ||
      (s.wildlife !== undefined && (!Array.isArray(s.wildlife) ||
        s.wildlife.length !== ranges.length ||
        !s.wildlife.every(v => num(v,0,s.elapsedDay+daySeconds+.001)))) ||
      !Array.isArray(s.pests) ||
      s.pests.length !== dens.length ||
      !s.pests.every((v) => num(v, 0, s.elapsedDay + pestDelay + 0.001)) ||
      !int(s.savedAt, 0, 8640000000000000) ||
      !int(s.xp) ||
      s.level !== levelForXP(s.xp + s.xpCredit) ||
      !position(s.x, s.z) ||
      !num(s.yaw, -1e10) ||
      !num(s.pitch, -1.16, 1.1) ||
      !num(s.energy, 0, 100) ||
      !int(s.hp, 0, maxHealth(s.level) + s.charms.stones * 5) ||
      !int(s.blade, 1, 4) ||
      !int(s.armor, 0, 3) ||
      !int(s.trust, 0, 100) ||
      ![s.iron, s.bread, s.tonic, s.kills, s.seed].every((v) => int(v)) ||
      ![s.elapsedDay, s.nextSpawn, s.t].every((v) => num(v)) ||
      (s.clockOffset !== undefined && !num(s.clockOffset, 0, s.elapsedDay)) ||
      !int(s.quality, 0, 3) ||
      ![s.started, s.lens, s.muted].every((v) => typeof v === "boolean") ||
      !Array.isArray(s.actors) ||
      s.actors.length !== actors.length
    )
      return null;
    if (
      s.watch !== undefined &&
      (!Array.isArray(s.watch) ||
        s.watch.length !== actors.filter((a) => !a.friend).length ||
        s.watch.some(
          (row) =>
            !Array.isArray(row) ||
            (row.length !== 8 &&
              (row.length !== 11 ||
                typeof row[8] !== "boolean" ||
                !num(row[9], 0, s.elapsedDay + 2) ||
                !int(row[10], -1))) ||
            !int(row[0], -1) ||
            !int(row[1], -1) ||
            typeof row[2] !== "boolean" ||
            !(
              row[3] === null ||
              (typeof row[3] === "string" && /^[a-z]{1,16}$/.test(row[3]))
            ) ||
            !num(row[4]) ||
            !num(row[5], -100, 100) ||
            !num(row[6], 0, s.elapsedDay + 1) ||
            typeof row[7] !== "boolean",
        ))
    )
      return null;
    const v = s.village,
      raid = v.raid;
    if(v.felled!=null && !int(v.felled,0,dayAt(s.elapsedDay,savedOffset(s))))return null;
    if(v.repairs!==undefined && (!Array.isArray(v.repairs)||![towns.length,repairCount].includes(v.repairs.length) ||
      !v.repairs.every((row,town)=>row===null||(
        Array.isArray(row)&&row.length===2&&num(row[1],-3,4.8)&&
        crateSites.some(c=>repairIndex(c)===town&&c.bit===row[0]&&(s.brokenCrates&c.bit))
      ))))return null;
    if (
      !int(v.defenses) ||
      !num(v.next) ||
      !Array.isArray(v.looted) ||
      !v.looted.every(town)
    )
      return null;
    // Earlier layout-5 saves have never rolled for a sighting.
    const o = v.sighting;
    if (o != null) {
      const [x, z] = towns[1];
      if (
        !int(o.day, 0, dayAt(s.elapsedDay, savedOffset(s))) ||
        !num(o.until, 0, s.elapsedDay + 45.001) ||
        (o.until > 0 &&
          (!num(o.x, x - 16, x + 16) ||
            !num(o.z, z - 16, z + 16) ||
            !num(o.angle, -1e6, 1e6)))
      )
        return null;
    }
    if (
      raid !== null &&
      (!town(raid.town) ||
        (raid.sea !== undefined &&
          (typeof raid.sea !== "boolean" || (raid.sea && raid.town !== 0))) ||
        !num(raid.elapsed, 0, 106) ||
        !num(raid.health, 0, 100) ||
        !Array.isArray(raid.raiders) ||
        !int(raid.raiders.length, 1, 2) ||
        !raid.raiders.every(
          (i) => int(i, 0, actors.length - 1) && !actors[i].friend,
        ))
    )
      return null;
    for (const [i, a] of s.actors.entries()) {
      const friend = actors[i].friend;
      if (
        a.id !== actors[i].id ||
        !(friend ? a.level === 0 : int(a.level, 1, s.level + 1)) ||
        !actorFields.every((k) => num(a[k], -1e10)) ||
        !actorFlags.every((k) => typeof a[k] === "boolean") ||
        !position(a.x, a.z) ||
        !position(a.homeX, a.homeZ) ||
        (!friend &&
          (!vikingGround(a.x, a.z) || !vikingGround(a.homeX, a.homeZ))) ||
        !num(a.size, 0.7, 1.05) ||
        !num(a.life, 0, friend ? 42 : rankAt(a.level).hp) ||
        (friend &&
          a.personalTrust !== undefined &&
          !int(a.personalTrust, 0, 100)) ||
        (friend &&
          a.fright !== undefined &&
          (!num(a.fright, 0, 6) || !num(a.escapeHeading, -100, 100))) ||
        !num(a.wind, 0, friend ? 0 : 1) ||
        (a.siege && !raid?.raiders.includes(i))
      )
        return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function openStore(actors, can, canRestore) {
  let stored = null,
    available = true,
    invalid = false;
  const defaults = actors.map(captureActor);
  const parse = (raw) => readSave(raw, actors, can, canRestore, defaults);
  try {
    const raw = localStorage.getItem(key);
    stored = parse(raw);
    invalid = raw !== null && !stored;
    localStorage.setItem(key + ".probe", "1");
    localStorage.removeItem(key + ".probe");
  } catch {
    available = false;
  }
  return {
    parse,
    get current() {
      return stored;
    },
    get available() {
      return available;
    },
    get invalid() {
      return invalid;
    },
    write(state) {
      const raw = JSON.stringify(state);
      stored = state;
      invalid = false;
      try {
        localStorage.setItem(key, raw);
        available = true;
      } catch {
        available = false;
      }
      return available;
    },
    download() {
      if (!stored) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(stored)], { type: "application/json" }),
      );
      a.download =
        "Voxgaard-level-" + stored.level + "-" + stored.savedAt + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    },
  };
}
