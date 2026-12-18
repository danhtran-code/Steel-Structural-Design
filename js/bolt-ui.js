// Tab "Liên kết bu lông" và tab "Chân cột – bu lông neo": cùng một giao diện (conn-ui.js), khác cấu hình.
import { mountConn } from './conn-ui.js';
import { KIT as BOLT } from './bolt.js';
import { KIT as BASE } from './base.js';

export const mountBolt = C => mountConn(C, BOLT);
export const mountBase = C => mountConn(C, BASE);
