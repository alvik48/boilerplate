// Other workspace packages are fine; only `@packages/db-*` is the data layer.
import { formatAmount } from '@packages/shared-format';

export const isFreeLabel = (amount: number): boolean => formatAmount(amount) === '0';
