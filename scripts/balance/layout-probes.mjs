import {calibrate} from './search.mjs';
import {withEvaluators} from './pool.mjs';

const selected=await withEvaluators(calibrate);
console.log(JSON.stringify(selected));
