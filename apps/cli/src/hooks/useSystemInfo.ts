import os from 'node:os';
import { useEffect, useState } from 'react';

export function useSystemInfo(open: boolean) {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    setTime(new Date());
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [open]);

  const hours = time.getHours();

  const timeStr = `${[
    `${hours % 12 || 12}`,
    time.getMinutes().toString().padStart(2, '0'),
    time.getSeconds().toString().padStart(2, '0'),
  ].join(':')} ${hours >= 12 ? 'PM' : 'AM'}`;

  const month = (time.getMonth() + 1).toString().padStart(2, '0');
  const day = time.getDate().toString().padStart(2, '0');
  const year = time.getFullYear().toString().slice(-2);

  return {
    timeStr,
    dateStr: `${month}/${day}/${year}`,
    monthName: time.toLocaleString('en-US', { month: 'long' }),
    dayName: time.toLocaleString('en-US', { weekday: 'long' }),
    username: os.userInfo().username,
    hostname: os.hostname(),
  };
}
