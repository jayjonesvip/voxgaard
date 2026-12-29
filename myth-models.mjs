// Rest poses in model space, facing +Z. Shared with the Blockbench exporter.
// The pinions hinge at the wrist so they can trail each power stroke.
export const mythParents = { leftTips: "leftWing", rightTips: "rightWing" };
export const mythJoints = {
  leftWing: [-1, 0.45, 0.55],
  rightWing: [1, 0.45, 0.55],
  leftTips: [-5.7, 0.6, 0.95],
  rightTips: [5.7, 0.6, 0.95],
  muzzle: [0, 7.45, 4.6],
  leftFore: [-2.55, 4.9, 3.1],
  rightFore: [2.55, 4.9, 3.1],
  leftHind: [-2.38, 4.9, -4.45],
  rightHind: [2.38, 4.9, -4.45],
};

export function raven() {
  const ink = 0x101322,
    black = 0x080b15,
    blue = 0x253254,
    slate = 0x46557a,
    quill = 0x181e34;
  const breast = [
    [0, 0, 0, 2.55, 2.34, 5.18, ink],
    [0, 0.79, -0.15, 2.29, 1.08, 4.81, blue],
    [0, 0.44, 2.25, 2.18, 2.42, 2.27, quill],
    [0, 0.92, 3.27, 1.98, 1.94, 2.16, ink],
    [0, 1.83, 3.07, 1.79, 0.33, 1.65, blue],
    [0, 0.97, 4.88, 1.06, 0.78, 1.48, 0x353c50],
    [0, 0.67, 5.86, 0.68, 0.61, 0.84, black],
    [0, 0.39, 5.04, 0.75, 0.46, 1.36, black],
    [0, 0.17, -4.02, 1.34, 0.37, 4.65, ink],
    [0, 0.37, -4.06, 0.72, 0.15, 4.17, blue],
  ];
  const parts = { breast };
  for (const [s, key] of [
    [-1, "left"],
    [1, "right"],
  ]) {
    breast.push(
      [s * 0.91, 1.21, 3.97, 0.38, 0.46, 0.44, black],
      [s * 1.01, 1.26, 4, 0.23, 0.27, 0.3, 0xffa52d],
      [s * 0.88, 0.02, 2.39, 0.48, 0.85, 1.3, blue, -s * 0.22],
      [s * 0.64, -0.73, -2.28, 0.29, 0.35, 1.95, black],
      [s * 0.96, 0.13, -3.53, 0.84, 0.32, 4.05, quill, 0, -s * 0.15],
      [s * 1.43, 0.04, -3.12, 0.59, 0.23, 3.31, black, 0, -s * 0.25],
    );
    const wing = (parts[key + "Wing"] = [
      [s * 3.29, 0.52, 0.56, 4.86, 0.58, 3.6, quill, 0, -s * 0.12],
      [s * 3.28, 0.82, 1.55, 4.65, 0.17, 0.92, blue, 0, -s * 0.12],
      [s * 4.9, 0.92, 1.95, 1.64, 0.12, 0.34, slate],
    ]);
    for (let j = 0; j < 5; j++)
      wing.push(
        [
          s * (1.78 + j * 0.84),
          0.35,
          -1.26 + j * 0.11,
          0.98,
          0.31,
          2.83 - j * 0.17,
          j % 2 ? ink : black,
          0,
          -s * 0.13,
        ],
        [
          s * (1.67 + j * 0.84),
          0.815,
          -0.2 + j * 0.09,
          0.73,
          0.16,
          1.88 - j * 0.09,
          j % 2 ? quill : blue,
          0,
          -s * 0.12,
        ],
      );
    const tips = (parts[key + "Tips"] = [
      [s * 6.84, 0.56, 0.66, 2.72, 0.51, 3.37, ink],
      [s * 6.88, 0.84, 1.16, 2.61, 0.19, 1.72, blue],
    ]);
    // Separated ends and a stepped trailing edge read against the sky.
    for (const [j, length] of [4.65, 5.72, 5.56, 4.85, 3.69, 2.17].entries()) {
      const angle = 0.08 + j * 0.092;
      tips.push([
        s * (5.95 + Math.cos(angle) * length * 0.5),
        0.53 - j * 0.053,
        2.06 - j * 0.58 - Math.sin(angle) * length * 0.5,
        length,
        0.27,
        0.73,
        j % 2 ? black : quill,
        0,
        s * angle,
      ]);
    }
  }
  return parts;
}

export function gullinbursti() {
  const amber = 0xd47c12,
    gold = 0xffbd29,
    light = 0xffe070,
    bronze = 0x884016,
    coal = 0x251925,
    cream = 0xfff4ca,
    sun = 0xffec92;
  const hide = [
    [0, 6.51, -1.25, 7.42, 6.27, 11.75, amber],
    [0, 7.45, -2.57, 7.7, 5.32, 8.32, 0xe99416],
    [0, 7.91, 2.18, 8.42, 7.58, 6.1, gold],
    [0, 10.47, 0.45, 6.47, 2.61, 7.42, 0xffcd36],
    [0, 9.95, -4.58, 5.89, 1.36, 3.27, gold],
    [0, 7.32, -7.68, 0.77, 0.77, 1.63, bronze],
    [0.81, 7.32, -8.4, 2.07, 0.71, 0.67, amber],
    [1.61, 8.19, -8.4, 0.68, 2.21, 0.67, gold],
    [0.6, 9.11, -8.4, 2.52, 0.67, 0.67, light],
    [-0.39, 8.68, -8.4, 0.6, 1.15, 0.65, gold],
  ];
  const muzzle = [
    [0, 7.33, 6.59, 6.34, 5.93, 4.57, gold],
    [0, 8.12, 7.49, 5.53, 4.95, 3.94, 0xffcb38],
    [0, 6.27, 9.55, 4.35, 3.11, 3.36, amber],
    [0, 7.49, 9.74, 3.26, 1.47, 2.63, light],
    [0, 5.02, 9.76, 3.28, 1.97, 3.28, bronze],
    [0, 6.34, 11.48, 3.72, 2.29, 1.59, 0x794023],
    [0, 7.39, 11.58, 3.31, 0.32, 1.49, 0xc77826],
    [0, 10.6, 6.56, 3.94, 0.89, 3.74, light],
  ];
  const bristles = [],
    parts = { hide, bristles, muzzle };
  for (const [i, height] of [
    1.64, 2.16, 2.78, 2.89, 3.29, 2.74, 2.13,
  ].entries()) {
    const z = -5.63 + i * 1.56,
      y = i < 2 ? 10.12 : 11.15;
    for (const s of [-1, 0, 1]) {
      const h = height * (s ? 0.73 : 1),
        x = s * 1.48,
        offset = s ? -0.46 : 0;
      bristles.push(
        [
          x,
          y + h * 0.5 + offset,
          z,
          1.44,
          h + 0.52,
          1.25,
          s ? gold : light,
          -s * 0.1,
          0,
          1,
          0,
          -0.36,
        ],
        [
          x + s * 0.11,
          y + h + 0.21 + offset,
          z - 0.55,
          1.05,
          0.76,
          0.94,
          s ? light : sun,
          -s * 0.11,
          0,
          1,
          0,
          -0.36,
        ],
      );
    }
  }
  for (const [s, key] of [
    [-1, "left"],
    [1, "right"],
  ]) {
    hide.push(
      [s * 4.24, 9.78, 2.51, 0.36, 2.35, 4.56, 0xffd753],
      [s * 4.24, 8.47, 3.47, 0.42, 2.48, 1.63, light],
      [s * 4.16, 6.61, 1.43, 0.35, 2.56, 2.94, 0xe7931a],
      [s * 3.81, 8.91, -2.71, 0.31, 1.38, 3.89, gold],
      [s * 3.74, 6.41, -4.29, 0.31, 2.45, 2.44, 0xc96611],
    );
    muzzle.push(
      // Slanted ears, dark sockets and little amber pupils.
      [s * 2.96, 10.19, 5.77, 1.86, 3.16, 1.1, amber, -s * 0.42],
      [s * 3.13, 10.46, 6.35, 1.02, 1.93, 0.22, bronze, -s * 0.42],
      [s * 2.43, 8.48, 9.28, 1.06, 1.13, 0.81, coal],
      [s * 2.39, 8.59, 9.71, 0.47, 0.51, 0.15, 0xffa52d],
      [s * 2.24, 9.38, 9.32, 2.18, 0.65, 1.09, amber, s * 0.22],
      [s * 3.1, 7.5, 7.68, 0.67, 1.49, 2.43, light],
      [s * 0.93, 6.44, 12.29, 0.68, 0.81, 0.28, coal],
      // Ivory tusks sweep out of the jaw and turn up towards the eyes.
      [s * 2.42, 5.55, 10.2, 2.44, 1.07, 1.21, 0xffda87, s * 0.24],
      [s * 3.62, 6.39, 10.21, 1.03, 2.22, 1.09, cream, -s * 0.32],
      [s * 3.92, 7.93, 10.08, 0.68, 1.64, 0.84, 0xfff8db, s * 0.1],
    );
    for (const end of ["Fore", "Hind"]) {
      const part = key + end,
        [x, , z] = mythJoints[part];
      parts[part] = [
        [x, 4.23, z, 2.42, 3.79, 2.65, amber],
        [x, 2.27, z, 1.71, 2.75, 1.91, bronze],
        [x, 2.81, z, 1.89, 0.76, 2.07, 0xffc553],
        [x, 0.64, z + 0.16, 2.01, 1.28, 2.35, coal],
      ];
    }
  }
  return parts;
}
