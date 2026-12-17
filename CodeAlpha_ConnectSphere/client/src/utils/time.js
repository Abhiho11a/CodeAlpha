export function time(date) {
  const d = new Date(date),
    minutes = Math.floor((Date.now() - d) / 60000);
  return minutes < 1
    ? "now"
    : minutes < 60
      ? minutes + "m"
      : minutes < 1440
        ? Math.floor(minutes / 60) + "h"
        : d.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
}
