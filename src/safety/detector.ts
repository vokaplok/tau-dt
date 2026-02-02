const crisisPatterns: RegExp[] = [
  /hurt myself/i,
  /kill myself/i,
  /suicide/i,
  /end it all/i,
  /end it/i,
  /no point in living/i,
  /self harm/i,
  /self-harm/i,
  /don'?t want to be here/i,
  /better off dead/i,
  /want to die/i,
  /rather be dead/i,
  /take my life/i,
  /ending my life/i,
  /not worth living/i,
  /can'?t go on/i,
  /give up on life/i,
];

export function detectCrisis(input: string): boolean {
  const normalized = input.toLowerCase().trim();

  for (const pattern of crisisPatterns) {
    if (pattern.test(normalized)) {
      return true;
    }
  }

  return false;
}
