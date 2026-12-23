export function parse(source) {
  const [title, ...parts] = source.trim().replaceAll("\r", "").split(/\n\n+/);
  if (!/^# \d+ · .+$/.test(title) || !parts.length || parts.length % 2)
    throw Error("Expected title and heading/paragraph pairs");
  const lines = [];
  for (let i = 0; i < parts.length; i += 2) {
    const line = parts[i + 1];
    if (
      !/^## .+$/.test(parts[i]) ||
      !line.trim() ||
      /[\n#<>|*`\[\]]/.test(line)
    )
      throw Error("Check section " + parts[i]);
    lines.push(line);
  }
  return lines;
}
export const budget = (seconds) =>
  Math.min(
    4400,
    Math.floor((0.91 * 16 * 1024 ** 2 * 8) / 1000 / seconds - 128),
  );
