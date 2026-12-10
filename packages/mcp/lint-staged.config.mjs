// @ts-check
import { packageTasks } from '../../lint-staged.config.mjs';

// Equal to the `lint` script: eslint src.
export default packageTasks(import.meta.dirname, /^src\//);
