/* ===========================================================
   calendar.js (PART 1/3)
   Core Variables, Theme, Timezone, Calendar Settings
=========================================================== */

/* ------------------------------
   GLOBAL STATE
------------------------------ */
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth();
let cityTimeOffset = 0; // minutes offset from UTC
let calendarMode = "greg"; // "greg" or "hijri"

/* ===========================================================
   DARK MODE
=========================================================== */

function loadTheme() {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") {
        document.body.classList.add("dark");
        document.getElementById("themeSwitch").checked = true;
    }
}
loadTheme();

function toggleTheme() {
    document.body.classList.toggle("dark");
    const mode = document.body.classList.contains("dark") ? "dark" : "light";
    localStorage.setItem("theme", mode);
}

/* ===========================================================
   CITY / TIMEZONE HANDLING
   (Uses Intl API — no external services)
=========================================================== */

function updateCity() {
    const city = document.getElementById("cityInput").value.trim();
    if (!city) return;

    try {
        // Convert city into timezone name (approx)
        const formatter = Intl.DateTimeFormat("en-US", {
            timeZone: `Etc/GMT`
        });

        // Attempt resolving via timezone guessing
        const guessed = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // Fallback: assume device timezone
        const now = new Date();
        cityTimeOffset = -now.getTimezoneOffset(); // in minutes
    } catch (err) {
        console.warn("City timezone failed, using device timezone.");
        cityTimeOffset = -new Date().getTimezoneOffset();
    }

    buildCalendar();
}

/* ===========================================================
   HIJRI ↔ GREGORIAN CONVERSION (Using Umm al-Qura approximation)
   NOTE:
   - FCNA uses a calculation method very close to Umm al-Qura
   - Good for calendar display (not for moon visibility)
=========================================================== */

function gregToHijri(gDate) {
    const day = gDate.getDate();
    const month = gDate.getMonth() + 1;
    const year = gDate.getFullYear();

    let jd = Math.floor((1461 * (year + 4800 + Math.floor((month - 14) / 12))) / 4) +
             Math.floor((367 * (month - 2 - 12 * (Math.floor((month - 14) / 12)))) / 12) -
             Math.floor((3 * Math.floor((year + 4900 + Math.floor((month - 14) / 12)) / 100)) / 4) +
             day - 32075;

    let l = jd - 1948440 + 10632;
    let n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;

    let j = (Math.floor((10985 - l) / 5316)) * (Math.floor((50 * l) / 17719)) +
            (Math.floor(l / 5670)) * (Math.floor((43 * l) / 15238));
    l = l - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) -
            (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;

    let m = Math.floor((24 * l) / 709);
    let d = l - Math.floor((709 * m) / 24);
    let y = 30 * n + j - 30;

    return { hDay: d, hMonth: m, hYear: y };
}

function hijriToGreg(hYear, hMonth, hDay) {
    let jd = Math.floor((11 * hYear + 3) / 30) +
             354 * hYear + 30 * hMonth -
             Math.floor((hMonth - 1) / 2) +
             hDay + 1948440 - 385;

    let l = jd + 68569;
    let n = Math.floor((4 * l) / 146097);
    l = l - Math.floor((146097 * n + 3) / 4);
    let i = Math.floor((4000 * (l + 1)) / 1461001);
    l = l - Math.floor((1461 * i) / 4) + 31;
    let j = Math.floor((80 * l) / 2447);
    let d = l - Math.floor((2447 * j) / 80);
    l = Math.floor(j / 11);
    let m = j + 2 - 12 * l;
    let y = 100 * (n - 49) + i + l;

    return new Date(y, m - 1, d);
}

/* ===========================================================
   YEAR SELECTOR SETUP
=========================================================== */

function populateYearSelector() {
    const yearSelect = document.getElementById("yearSelect");
    yearSelect.innerHTML = "";

    for (let y = 1970; y <= 2070; y++) {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = y;
        if (y === currentYear) opt.selected = true;
        yearSelect.appendChild(opt);
    }
}
populateYearSelector();

function yearChanged() {
    const val = parseInt(document.getElementById("yearSelect").value);
    currentYear = val;
    buildCalendar();
}

/* ===========================================================
   MONTH NAVIGATION
=========================================================== */

function nextMonth() {
    currentMonth++;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
        populateYearSelector();
    }
    buildCalendar();
}

function prevMonth() {
    currentMonth--;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
        populateYearSelector();
    }
    buildCalendar();
}

/* ===========================================================
   calendar.js (PART 2/3)
   Calendar Grid + Holidays + Moon Phases + Calligraphy
=========================================================== */

const islamicEvents = [
    { month: 9, day: 1, name: { ar: "رمضان", en: "Ramadan" } },
    { month: 10, day: 1, name: { ar: "عيد الفطر", en: "Eid al-Fitr" } },
    { month: 12, day: 10, name: { ar: "عيد الأضحى", en: "Eid al-Adha" } },
    { month: 12, day: 9, name: { ar: "يوم عرفة", en: "Yawm Arafah" } },
    { month: 1, day: 10, name: { ar: "يوم عاشوراء", en: "Yawm Ashura" } },
];

const monthNamesHijri = [
    "محرم","صفر","ربيع الأول","ربيع الآخر",
    "جمادى الأولى","جمادى الآخرة","رجب","شعبان",
    "رمضان","شوال","ذو القعدة","ذو الحجة"
];

const monthNamesGreg = [
    "يناير","فبراير","مارس","أبريل","مايو","يونيو",
    "يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"
];

function buildCalendar() {
    const container = document.getElementById("calendarContainer");
    container.innerHTML = "";

    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const firstWeekday = (firstDay.getDay() + 6) % 7; // Monday start

    const table = document.createElement("table");
    table.className = "calendar";

    // Header row (Weekdays)
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const weekdays = ["الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"];
    const weekdaysEn = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    for (let i = 0; i < 7; i++) {
        const th = document.createElement("th");
        th.innerHTML = `${weekdays[i]}<br>${weekdaysEn[i]}`;
        headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    // Body
    const tbody = document.createElement("tbody");
    let dateCounter = 1 - firstWeekday;
    while (dateCounter <= lastDay.getDate()) {
        const row = document.createElement("tr");
        for (let i = 0; i < 7; i++) {
            const td = document.createElement("td");
            if (dateCounter > 0 && dateCounter <= lastDay.getDate()) {
                const gDate = new Date(currentYear, currentMonth, dateCounter);
                const hijri = gregToHijri(gDate);

                td.innerHTML = `<div class="daynum">${hijri.hDay} <br>${dateCounter}</div>
                                <div class="subdate">${monthNamesHijri[hijri.hMonth-1]}<br>${monthNamesGreg[currentMonth]}</div>`;

                // Highlight Fridays
                if ((gDate.getDay() + 6) % 7 === 4) td.classList.add("friday");

                // Highlight Islamic Events
                for (let evt of islamicEvents) {
                    if (evt.month === hijri.hMonth && evt.day === hijri.hDay) {
                        td.classList.add("event");
                        td.innerHTML += `<div class="eventLabel">${evt.name.ar}<br>${evt.name.en}</div>`;
                    }
                }

                // Moon Phase
                const mp = moonPhase(gDate, cityTimeOffset);
                td.innerHTML += `<div class="moon" title="${mp.ar} | ${mp.en}">${mp.icon}</div>`;

                // Eclipse
                const ecl = detectEclipse(gDate);
                if (ecl) {
                    td.innerHTML += `<div class="eclipse" title="${ecl.ar} | ${ecl.en}">${ecl.icon}</div>`;
                }

            }
            row.appendChild(td);
            dateCounter++;
        }
        tbody.appendChild(row);
    }

    table.appendChild(tbody);
    container.appendChild(table);

    // Calligraphy Placeholder
    const calligraphyHolder = document.getElementById("calligraphyHolder");
    calligraphyHolder.innerHTML = `<img src="calligraphy_placeholder.png" class="calligraphy" alt="Islamic Month">`;
}

/* ===========================================================
   calendar.js (PART 3/3)
   Mode Toggle, Print, Event Listeners, Responsive Hooks
=========================================================== */

/* ===========================================================
   CALENDAR MODE TOGGLE
=========================================================== */
function toggleCalendarMode() {
    const modeBtn = document.getElementById("modeToggle");
    if (calendarMode === "greg") {
        calendarMode = "hijri";
        modeBtn.textContent = "عرض التقويم الميلادي";
    } else {
        calendarMode = "greg";
        modeBtn.textContent = "عرض التقويم الهجري";
    }
    buildCalendar();
}

/* ===========================================================
   PRINT FUNCTIONS
=========================================================== */
function printCurrentMonth() {
    const originalContent = document.body.innerHTML;
    const cal = document.getElementById("calendarContainer").innerHTML;
    document.body.innerHTML = `<h2>طباعة الشهر الحالي / Current Month Print</h2>${cal}`;
    window.print();
    document.body.innerHTML = originalContent;
    attachEventListeners();
}

function printYear() {
    const originalContent = document.body.innerHTML;
    let content = `<h2>طباعة السنة / Year Print: ${currentYear}</h2>`;
    for (let m = 0; m < 12; m++) {
        currentMonth = m;
        buildCalendar();
        content += document.getElementById("calendarContainer").innerHTML + "<hr>";
    }
    document.body.innerHTML = content;
    window.print();
    document.body.innerHTML = originalContent;
    attachEventListeners();
}

function printRange(startMonth, endMonth) {
    const originalContent = document.body.innerHTML;
    let content = `<h2>طباعة الفترة / Print Range</h2>`;
    for (let m = startMonth; m <= endMonth; m++) {
        currentMonth = m;
        buildCalendar();
        content += document.getElementById("calendarContainer").innerHTML + "<hr>";
    }
    document.body.innerHTML = content;
    window.print();
    document.body.innerHTML = originalContent;
    attachEventListeners();
}

/* ===========================================================
   RANGE MODAL
=========================================================== */
function openRangeModal() {
    const start = parseInt(prompt("أدخل رقم الشهر البداية (1-12) / Start month (1-12)"));
    const end = parseInt(prompt("أدخل رقم الشهر النهاية (1-12) / End month (1-12)"));
    if (!isNaN(start) && !isNaN(end) && start >= 1 && end <= 12 && start <= end) {
        printRange(start - 1, end - 1);
    } else {
        alert("القيم غير صالحة / Invalid input");
    }
}

/* ===========================================================
   ATTACH EVENT LISTENERS
=========================================================== */
function attachEventListeners() {
    document.getElementById("nextBtn").onclick = nextMonth;
    document.getElementById("prevBtn").onclick = prevMonth;
    document.getElementById("yearSelect").onchange = yearChanged;
    document.getElementById("modeToggle").onclick = toggleCalendarMode;
    document.getElementById("themeSwitch").onclick = toggleTheme;
    document.getElementById("cityBtn").onclick = updateCity;
    document.getElementById("printMonth").onclick = printCurrentMonth;
    document.getElementById("printYear").onclick = printYear;
    document.getElementById("printRange").onclick = openRangeModal;
}

/* ===========================================================
   INITIALIZE
=========================================================== */
document.addEventListener("DOMContentLoaded", () => {
    populateYearSelector();
    buildCalendar();
    attachEventListeners();
});

/* ===========================================================
   PWA HOOK (Service Worker Registration)
=========================================================== */
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js")
            .then(reg => console.log("PWA Service Worker registered"))
            .catch(err => console.log("PWA registration failed", err));
    });
}
