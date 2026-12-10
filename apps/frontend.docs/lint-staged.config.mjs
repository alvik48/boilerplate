// @ts-check
import { packageTasks } from '../../lint-staged.config.mjs';

// Equal to the `lint` script, `eslint .`: the ESLint config decides what it reads.
export default packageTasks(import.meta.dirname, /./);
