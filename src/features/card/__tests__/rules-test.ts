// src/features/card/__tests__/rules-test.ts
// Tests for the rules of a card that need no database: sleep times, limits and the short lines on the screen.
import { checkGoal, checkHearing, checkMinutes, checkReading, checkRounds, checkSeva, checkTimes } from '../limits';
import { goalMet, sayHearing, sayMinutes, sayPhoneWaste, sayReading, sayRounds, saySeva, sayTimes } from '../summary';
import { isEveningBefore, minutesSlept, readTime, sayTime, splitTime } from '../times';

describe('sleep time belongs to the night before', () => {
  test('noon or later is the evening before, earlier is the card date', () => {
    expect(isEveningBefore('12:00')).toBe(true);
    expect(isEveningBefore('21:45')).toBe(true);
    expect(isEveningBefore('11:59')).toBe(false);
    expect(isEveningBefore('00:30')).toBe(false);
  });

  test.each([
    ['21:45', '04:10', 6 * 60 + 25],
    ['00:30', '05:00', 4 * 60 + 30],
    ['00:00', '04:00', 4 * 60],
  ])('bed %s, up %s', (bed, wake, minutes) => {
    expect(minutesSlept(bed, wake)).toBe(minutes);
  });

  test('refuses a wake time that is not after the bed time', () => {
    expect(checkTimes('09:45', '04:10')).toMatch(/am and pm/);
    expect(checkTimes('04:10', '04:10')).toMatch(/am and pm/);
    expect(checkTimes('21:45', '04:10')).toBeNull();
    expect(checkTimes(null, '04:10')).toBeNull();
  });

  test('refuses a night so long that am and pm must be mixed up', () => {
    expect(checkTimes('13:30', '16:00')).toBe('That would be 26 h 30 min of sleep. Please check am and pm.');
    expect(checkTimes('21:45', '16:10')).toMatch(/18 h 25 min/);
    expect(checkTimes('22:00', '14:00')).toMatch(/16 h/);
  });

  test.each([
    ['22:00', '13:59'],
    ['12:00', '03:59'],
    ['18:00', '09:00'],
    ['23:55', '00:05'],
    ['01:00', '04:00'],
    ['11:59', '12:00'],
  ])('allows bed %s, up %s', (bed, wake) => {
    expect(checkTimes(bed, wake)).toBeNull();
  });

  test('reads a typed time exactly as it was typed', () => {
    expect(readTime('9', '45', 'pm')).toBe('21:45');
    expect([readTime('12', '05', 'am'), readTime('12', '00', 'pm'), readTime('04', '5', 'am')]).toEqual(['00:05', '12:00', '04:05']);
    expect([readTime('', '45', 'pm'), readTime('9', '', 'pm'), readTime('0', '45', 'pm'), readTime('13', '00', 'pm'), readTime('9', '60', 'pm'), readTime('-9', '45', 'pm')]).toEqual(Array(6).fill(null));
  });

  test('splitting and reading a time gives the same time for every minute of the day', () => {
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        for (const is24 of [false, true]) {
          const parts = splitTime(time, is24);
          expect(readTime(parts.hour, parts.minute, parts.half)).toBe(time);
        }
      }
    }
  });

  test('writes times with am and pm', () => {
    expect(['00:05', '04:10', '12:00', '21:45'].map((time) => sayTime(time, false))).toEqual(['12:05 am', '4:10 am', '12:00 pm', '9:45 pm']);
  });

  test('a phone set to 24 hours has no am and pm anywhere', () => {
    expect(['00:05', '04:10', '12:00', '21:45'].map((time) => sayTime(time, true))).toEqual(['00:05', '04:10', '12:00', '21:45']);
    expect([readTime('0', '5', null), readTime('9', '45', null), readTime('23', '59', null)]).toEqual(['00:05', '09:45', '23:59']);
    expect([readTime('24', '00', null), readTime('9', '60', null), readTime('', '45', null)]).toEqual([null, null, null]);
    expect(sayTimes({ wakeTime: '04:10', sleepTime: '21:45' }, true)).toBe('Up at 04:10, slept 21:45');
    expect(checkTimes('09:45', '04:10', true)).toBe('The wake time is before the bed time. Please check both times.');
    expect(checkTimes('13:30', '16:00', true)).toBe('That would be 26 h 30 min of sleep. Please check both times.');
  });
});

describe('limits', () => {
  test.each([
    [checkRounds, 0, 500],
    [checkMinutes, 0, 1440],
    [checkGoal, 1, 200],
  ])('%p allows its lowest and highest value and nothing outside', (check, min, max) => {
    expect(check(min)).toBeNull();
    expect(check(max)).toBeNull();
    expect(check(min - 1)).toMatch(/must be/);
    expect(check(max + 1)).toMatch(/must be/);
    expect(check(min + 0.5)).toMatch(/must be/);
  });

  test('empty is allowed for rounds and minutes', () => {
    expect(checkRounds(null)).toBeNull();
    expect(checkMinutes(null)).toBeNull();
  });

  test('a book or a note needs a time, and 0 is a time', () => {
    expect(checkReading({ minutes: null, book: 'Bhagavad-gītā As It Is' })?.message).toMatch(/Add the time/);
    expect(checkHearing({ minutes: null, notes: 'Class', link: null })?.message).toMatch(/Add the time/);
    expect(checkReading({ minutes: 0, book: null })).toBeNull();
  });

  test('text limits count letters as the database does', () => {
    expect(checkReading({ minutes: 5, book: '🙏'.repeat(200) })).toBeNull();
    expect(checkReading({ minutes: 5, book: 'a'.repeat(201) })?.message).toMatch(/up to 200 letters. Now it has 201/);
    expect(checkHearing({ minutes: 5, notes: 'a'.repeat(2001), link: null })?.message).toMatch(/2000/);
    expect(checkHearing({ minutes: 5, notes: null, link: `https://a.in/${'a'.repeat(488)}` })?.message).toMatch(/500/);
    expect(checkSeva({ description: 'a'.repeat(301), minutes: null })?.message).toMatch(/300/);
  });

  test.each(['https://', 'http://', 'http://a b', 'https://a', 'https:///x', 'https://.com', 'https://you tube.com', 'https://youtube.com/a b', 'ftp://youtube.com/x', 'youtube.com/x'])('refuses the link %s', (link) => {
    expect(checkHearing({ minutes: 5, notes: null, link })?.message).toMatch(/does not look right/);
  });

  test.each(['HTTPS://youtube.com/x', 'https://www.youtube.com/@channel/live?v=x&t=1#a', 'http://192.168.1.5:8080/a.mp3', 'https://youtu.be', 'https://प्रवचन.भारत/क'])('allows the link %s', (link) => {
    expect(checkHearing({ minutes: 5, notes: null, link })).toBeNull();
  });

  test('seva needs a description and its time is optional', () => {
    expect(checkSeva({ description: '  ', minutes: 30 })?.message).toMatch(/Write what seva/);
    expect(checkSeva({ description: 'Kitchen', minutes: null })).toBeNull();
  });
});

describe('short lines on the card', () => {
  test('minutes', () => {
    expect([0, 45, 60, 90, 1440].map(sayMinutes)).toEqual(['0 min', '45 min', '1 h', '1 h 30 min', '24 h']);
  });

  test('empty and none are written differently', () => {
    expect(sayPhoneWaste(null)).toBeNull();
    expect(sayPhoneWaste(0)).toBe('None');
    expect(sayReading([])).toBeNull();
    expect(sayReading([{ minutes: 0, book: null }])).toBe('None');
    expect(sayRounds({ rounds: null, malaGoal: 16 }, 'full')).toBe('Not filled yet');
    expect(sayRounds({ rounds: 0, malaGoal: 16 }, 'full')).toBe('16 rounds to go');
  });

  test('one and several entries', () => {
    expect(sayReading([{ minutes: 45, book: 'Bhagavad-gītā As It Is' }])).toBe('45 min, Bhagavad-gītā As It Is');
    expect(sayReading([{ minutes: 45, book: 'A' }, { minutes: 30, book: 'B' }])).toBe('1 h 15 min, 2 books');
    expect(sayReading([{ minutes: 45, book: 'A' }, { minutes: 30, book: 'A' }])).toBe('1 h 15 min, A');
    expect(sayHearing([{ minutes: 60, notes: 'x', link: null }])).toBe('1 h, with notes');
    expect(sayHearing([{ minutes: 60, notes: 'x', link: null }, { minutes: 5, notes: null, link: null }])).toBe('1 h 5 min, 2 lectures');
    expect(saySeva([{ description: 'Kitchen', minutes: 60 }])).toBe('1 h, Kitchen');
    expect(saySeva([{ description: 'Kitchen', minutes: null }])).toBe('Kitchen');
  });

  test('the goal is met at the goal itself, not one round before', () => {
    expect([null, 0, 15, 16, 17].map((rounds) => goalMet({ rounds, malaGoal: 16 }))).toEqual([false, false, false, true, true]);
    expect([0, 1].map((rounds) => goalMet({ rounds, malaGoal: 1 }))).toEqual([false, true]);
  });

  test('times and rounds', () => {
    expect(sayTimes({ wakeTime: '04:10', sleepTime: '21:45' }, false)).toBe('Up at 4:10 am, slept 9:45 pm');
    expect(sayTimes({ wakeTime: null, sleepTime: '21:45' }, false)).toBe('Slept 9:45 pm');
    expect(sayTimes({ wakeTime: null, sleepTime: null }, false)).toBeNull();
    expect([12, 15, 16, 17, 20].map((rounds) => sayRounds({ rounds, malaGoal: 16 }, 'full'))).toEqual(['4 rounds to go', '1 round to go', 'Goal met', '1 extra round', '4 extra rounds']);
    expect([3, 20].map((rounds) => sayRounds({ rounds, malaGoal: 4 }, 'short'))).toEqual(['1 to go', '16 extra']);
  });
});
