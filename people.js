// The first greeting belongs to the speaker. Hearing someone else mention a
// trade, finding a workbench or reading a story doesn't count as a meeting.
const greetings = {
  Astravox: "I’m Astravox. Mind the threads.",
  Leifvox: "Leifvox, if you’re looking for the man with the nets.",
  Voxyrsa: "I’m Voxyrsa. Shut the gate behind you, will you?",
  Voxgrim: "They call me Voxgrim. I raised these rafters.",
  Sigvox: "Sigvox, at your service. Buying or trading?",
  Voxnar: "Voxnar’s the name. The geese know me by my whistle.",
  Voxinga: "I’m Voxinga. Best keep to the edge of the barley.",
  Voxjar: "Voxjar. Let me see that blade.",
  Runvox: "I’m Runvox. These are my sheep.",
  Ivarvox: "Ivarvox. I work the timber up here.",
  Halvox: "I’m Halvox. I’ve watched this harbor since I could walk.",
  Voxyra: "My name is Voxyra. I keep the herds of Birch Hollow.",
  Ketvox: "I’m Ketvox. I’ve made shields for three generations.",
  Voxvala: "Sit a while. They call me Voxvala.",
  Mayvox: "I’m Mayvox. You found the baker.",
  Oddvox: "Oddvox. You’ll know my work by the joints.",
  Freyvox: "I’m Freyvox. I stitch the hides here.",
  Torvox: "Torvox is my name. Come closer to the fire.",
  Jayvox: "Name’s Jayvox. Mind your step getting in.",
  Ragnavox: "I’m Ragnavox. I know that sword.",
  Stenvox: "Stenvox. We were on the same side once.",
};

export function acquaintances(changed) {
  const known = new Set();
  const has = (name) => known.has(name);
  function meet(name) {
    if (!name || has(name)) return false;
    known.add(name);
    changed();
    return true;
  }
  return {
    has,
    meet,
    label: (name, description) => (has(name) ? name : description),
    // Only built-in text goes into the panel. Save data is used for membership only.
    heading(name, description, first, info = "", title = name) {
      return (
        "<h1>" +
        (first ? description : title) +
        "</h1>" +
        (first ? '<p class="welcome">“' + greetings[name] + "”</p>" : "") +
        (info ? "<p>" + info + "</p><hr>" : "")
      );
    },
    snapshot: () => [...known],
    restore(names = []) {
      known.clear();
      for (const name of names) known.add(name);
    },
  };
}
