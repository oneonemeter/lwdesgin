/** Debounced：组态相关类 */
export class Debounced {

    public timerId
    public use = (func: (...args: unknown[]) => void, delay: number) => {
        return (...args: unknown[]) => {
            clearTimeout(this.timerId)
            this.timerId = setTimeout(() => {
                func.apply(this, args)
            }, delay);
        }
    }

    public debouncedChange = (e: { target: { value: string; }; }, func: (value: string) => void, delay: number) => {
        const debounced = this.use
        const debounceDelay = debounced(func, delay)
        debounceDelay(e.target.value)
    }
}
