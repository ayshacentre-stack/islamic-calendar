/* ===========================================================
   moon.js
   Moon Phase + Eclipse Detection Engine
   -------------------------------------
   • Computes approximate moon phase for each date.
   • Returns icon + Arabic/English name.
   • Detects simplified eclipse clusters.
=========================================================== */

/* ===========================================================
   Moon Phase Calculation (based on simple synodic period)
   Reference new moon: 2000-01-06 18:14 UTC
=========================================================== */
function moonPhase(date, tzOffset = 0) {

    // Adjust date for the city’s timezone
    const localDate = new Date(date.getTime() + tzOffset * 60 * 1000);

    const synodic = 2551443; // lunar cycle in seconds
    const newMoonBase = new Date("2000-01-06T18:14:00Z").getTime() / 1000;
    const now = localDate.getTime() / 1000;

    const phase = ((now - newMoonBase) % synodic) / synodic;

    if (phase < 0.03 || phase > 0.97)
        return { icon: "🌑", ar: "محاق", en: "New Moon" };
    if (phase < 0.22)
        return { icon: "🌒", ar: "هلال أول", en: "Waxing Crescent" };
    if (phase < 0.28)
        return { icon: "🌓", ar: "التربيع الأول", en: "First Quarter" };
    if (phase < 0.47)
        return { icon: "🌔", ar: "أحدب متزايد", en: "Waxing Gibbous" };
    if (phase < 0.53)
        return { icon: "🌕", ar: "بدر", en: "Full Moon" };
    if (phase < 0.72)
        return { icon: "🌖", ar: "أحدب متناقص", en: "Waning Gibbous" };
    if (phase < 0.78)
        return { icon: "🌗", ar: "التربيع الأخير", en: "Last Quarter" };

    return { icon: "🌘", ar: "هلال آخر", en: "Waning Crescent" };
}

/* ===========================================================
   Eclipse Detection (simplified cluster-based model)
   - Gives symbolic indication when near known eclipse seasons.
   - Real precise NASA calculations require polynomial ephemeris.
=========================================================== */
function detectEclipse(date) {
    const d = date.getUTCDate();
    const m = date.getUTCMonth() + 1;

    // Approximate solar eclipse clusters
    const solarClusters = [
        [4, 19], [10, 14], [3, 29], [8, 12]
    ];

    // Approximate lunar eclipse clusters
    const lunarClusters = [
        [5, 4], [11, 28], [1, 21], [7, 18]
    ];

    // Solar
    for (let c of solarClusters) {
        if (m === c[0] && Math.abs(d - c[1]) <= 1) {
            return { icon: "☀️", type: "solar", ar: "كسوف شمسي", en: "Solar Eclipse" };
        }
    }

    // Lunar
    for (let c of lunarClusters) {
        if (m === c[0] && Math.abs(d - c[1]) <= 1) {
            return { icon: "🌕", type: "lunar", ar: "خسوف قمري", en: "Lunar Eclipse" };
        }
    }

    return null;
}
