// The shared cabinet modules use these built-ins on iOS versions that lack them.
function install(target: object, key: string, value: unknown) {
  Object.defineProperty(target, key, { value, configurable: true, writable: true });
}

if (!Array.prototype.flat) {
  install(Array.prototype, 'flat', function (this: unknown[], depth = 1) {
    const result: unknown[] = [];
    function append(items: unknown[], remaining: number) {
      Array.prototype.forEach.call(items, (item: unknown) => {
        if (remaining > 0 && Array.isArray(item)) append(item, remaining - 1);
        else result.push(item);
      });
    }
    append(this, Math.trunc(depth) || 0);
    return result;
  });
}

if (!Array.prototype.flatMap) {
  install(Array.prototype, 'flatMap', function (
    this: unknown[], map: (item: unknown, index: number, items: unknown[]) => unknown, thisArg?: unknown,
  ) {
    return Array.prototype.map.call(this, map, thisArg).flat();
  });
}

if (!Array.prototype.at) {
  install(Array.prototype, 'at', function (this: unknown[], index: number) {
    const offset = Math.trunc(index) || 0;
    const position = offset < 0 ? this.length + offset : offset;
    return position >= 0 && position < this.length ? this[position] : undefined;
  });
}

if (!Object.fromEntries) {
  install(Object, 'fromEntries', function (entries: Iterable<readonly [PropertyKey, unknown]>) {
    const result = {};
    for (const [key, value] of entries) {
      Object.defineProperty(result, key, { value, configurable: true, writable: true, enumerable: true });
    }
    return result;
  });
}

if (!Object.hasOwn) {
  install(Object, 'hasOwn', function (object: object, key: PropertyKey) {
    return Object.prototype.hasOwnProperty.call(object, key);
  });
}
