/* Статус «открыто / закрыто» по времени сервиса, независимо от часового пояса посетителя */
(function () {
  'use strict';

  const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  function zonedNow(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type).value;
    return { day: WEEKDAYS[get('weekday')], minutes: Number(get('hour')) * 60 + Number(get('minute')) };
  }

  /** @returns {{ isOpen: boolean, text: string }} */
  function openStatus(schedule, date) {
    const now = zonedNow(date || new Date(), schedule.timeZone);
    const byDay = (day) => schedule.days.find((d) => d.day === day);
    const today = byDay(now.day);

    if (today.open && now.minutes >= toMinutes(today.open) && now.minutes < toMinutes(today.close)) {
      return { isOpen: true, text: schedule.openText };
    }
    if (today.open && now.minutes < toMinutes(today.open)) {
      return { isOpen: false, text: `${schedule.closedText}, ${schedule.reopenText} ${schedule.today} в ${today.open}` };
    }
    for (let offset = 1; offset <= 7; offset += 1) {
      const next = byDay((now.day + offset) % 7);
      if (next.open) return { isOpen: false, text: `${schedule.closedText}, ${schedule.reopenText} ${next.when} в ${next.open}` };
    }
    return { isOpen: false, text: schedule.closedText };
  }

  window.openStatus = openStatus;
})();
