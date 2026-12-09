/**
 * Deploys contracts/Guestbook.sol (compiled into contracts/Guestbook.json) to Base.
 *
 *   DEPLOYER_PRIVATE_KEY=0x... npx tsx scripts/deploy-guestbook.ts           # Base mainnet
 *   DEPLOYER_PRIVATE_KEY=0x... npx tsx scripts/deploy-guestbook.ts --sepolia # Base Sepolia
 *
 * Then set VITE_GUESTBOOK_ADDRESS=<printed address> in the Vercel project and redeploy.
 * The key is read from the environment only; never commit it.
 */
import { readFileSync } from 'node:fs'
import { createPublicClient, createWalletClient, http, type Hex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { base, baseSepolia } from 'viem/chains'

const key = process.env.DEPLOYER_PRIVATE_KEY as Hex | undefined
if (!key) { console.error('Set DEPLOYER_PRIVATE_KEY'); process.exit(1) }
const chain = process.argv.includes('--sepolia') ? baseSepolia : base
const { abi, bytecode } = JSON.parse(readFileSync('contracts/Guestbook.json', 'utf8'))
const account = privateKeyToAccount(key)
const wallet = createWalletClient({ account, chain, transport: http() })
const pub = createPublicClient({ chain, transport: http() })

console.log(`Deploying Guestbook to ${chain.name} from ${account.address}…`)
const hash = await wallet.deployContract({ abi, bytecode })
const receipt = await pub.waitForTransactionReceipt({ hash })
if (receipt.status !== 'success' || !receipt.contractAddress) throw new Error(`deploy failed: ${hash}`)
console.log(`Guestbook deployed at ${receipt.contractAddress} (tx ${hash})`)
console.log(`VITE_GUESTBOOK_ADDRESS=${receipt.contractAddress}`)
