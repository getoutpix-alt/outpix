// The wallet library signs with Node's Buffer, which browsers don't have.
// Without this, every message and transaction from an email or social wallet fails.
import { Buffer } from 'buffer/'
if (!globalThis.Buffer) globalThis.Buffer = Buffer
