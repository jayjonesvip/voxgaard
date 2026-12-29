// The first ten villagers keep their original ids. Elders are appended to
// the roster so existing villages, raid participants and saves stay aligned.
export const elderTrust = 75;
export const elders = [
  [
    "Halvox",
    "Harbor elder",
    "Watch the black birds fly low. A sail can hide behind the point, but those two see over it. When the striped sail turns in, watch the end of the fishing pier.",
    "The man lifting a horn to his lips might be drinking. If he points it at the sky, his friends will soon know where you are. Listen for the answer.",
  ],
  [
    "Voxyra",
    "Keeper of the herds",
    "The first sow I raised took a whole fence apart. Even she never left sparks behind her. Sometimes Freyr’s boar comes down this very street. Give him room.",
    "A man running off with a sack has his hands full. His companions may still be guarding the chest. Look for the gold latch before you give chase.",
  ],
  [
    "Ketvox",
    "Old shield maker",
    "A Huscarl holds his shield with the grain across his arm. You can beat iron on that wood all day. Wait until he swings, catch his axe on your shield, then cut.",
    "The chief has a second blow ready if the first one bites. Keep your shield up. Once he starts a swing, try to get behind his shield.",
  ],
  [
    "Voxvala",
    "Mountain seer",
    "From this height even a torch looks like a star. Two moving together are a patrol. If you want to pass, let them move on before you cross.",
    "A sleeping hunter will hear your boots if you get too close. Leave a few strides between you. His waking friends can still sound the alarm.",
  ],
];
export function counsel(id, patrol, player, people) {
  const [, , first, second] = elders[id - 10];
  let closest,
    range = 38;
  for (const a of patrol) {
    if (a.life <= 0 || a.boarding) continue;
    const d = Math.hypot(a.x - player.x, a.z - player.z);
    if (d < range) {
      closest = a;
      range = d;
    }
  }
  if (!closest)
    return [first, second, "The roads near us are quiet for the moment."];
  const compass = [
    "east",
    "southeast",
    "south",
    "southwest",
    "west",
    "northwest",
    "north",
    "northeast",
  ];
  const dir =
    compass[
      (Math.round(
        (Math.atan2(closest.z - player.z, closest.x - player.x) * 4) / Math.PI,
      ) +
        8) %
        8
    ];
  const doing = closest.raiding
    ? "raiding our stores"
    : closest.awake
      ? "on the hunt"
      : closest.activity || "on watch";
  return [
    first,
    second,
    "Watch the " +
      dir +
      ". " +
      (people.has(closest.name) ? closest.name + " the " : "The ") +
      closest.personality +
      " is " +
      doing +
      ".",
  ];
}
