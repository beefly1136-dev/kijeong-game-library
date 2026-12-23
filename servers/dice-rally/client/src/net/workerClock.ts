import type { Clock } from '../../../server/src/gameManager';

/**
 * Web Worker가 시간을 재는 시계.
 * 선생님 탭이 TV 무대 탭 뒤에 가려져도 브라우저의 타이머 지연(1초 단위)을 피합니다.
 */
export function createWorkerClock(): Clock | null {
  try {
    const src = `
      const ids = new Map();
      onmessage = (e) => {
        const { op, id, ms } = e.data;
        if (op === 'timeout') ids.set(id, setTimeout(() => { ids.delete(id); postMessage(id); }, ms));
        else if (op === 'interval') ids.set(id, setInterval(() => postMessage(id), ms));
        else { clearTimeout(ids.get(id)); clearInterval(ids.get(id)); ids.delete(id); }
      };`;
    const worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    const fns = new Map<number, { fn: () => void; once: boolean }>();
    let seq = 0;
    worker.onmessage = (e: MessageEvent<number>) => {
      const item = fns.get(e.data);
      if (!item) return;
      if (item.once) fns.delete(e.data);
      item.fn();
    };
    const add = (op: 'timeout' | 'interval') => (fn: () => void, ms: number) => {
      const id = ++seq;
      fns.set(id, { fn, once: op === 'timeout' });
      worker.postMessage({ op, id, ms });
      return id;
    };
    const clear = (id: number) => {
      if (fns.delete(id)) worker.postMessage({ op: 'clear', id });
    };
    return { setTimeout: add('timeout'), setInterval: add('interval'), clearTimeout: clear, clearInterval: clear };
  } catch {
    return null;
  }
}
