import type { Dayjs } from "dayjs";

/** 折线图历史查询使用的时间范围 */
export interface DateSelectionObj {
  start?: Dayjs;
  end?: Dayjs;
}
