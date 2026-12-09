import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  WagmiProvider, createConfig, http, useChainId, useConnect, useConnection, useConnectors, useDisconnect,
  useReadContract, useSwitchChain, useWaitForTransactionReceipt, useWriteContract,
} from 'wagmi';
import { base } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';
import { guestbookAbi } from '../lib/guestbookAbi';
import { GUESTBOOK_ADDRESS } from '../lib/chain';

const config = createConfig({
  chains: [base],
  connectors: [injected()],
  transports: { [base.id]: http() },
});
const queryClient = new QueryClient();
const address = GUESTBOOK_ADDRESS as `0x${string}`;
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

function Panel() {
  const { address: me, isConnected } = useConnection();
  const connectors = useConnectors();
  const connect = useConnect();
  const disconnect = useDisconnect();
  const chainId = useChainId();
  const switchChain = useSwitchChain();
  const write = useWriteContract();
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const count = useReadContract({ address, abi: guestbookAbi, functionName: 'count', chainId: base.id });
  const recent = useReadContract({ address, abi: guestbookAbi, functionName: 'recent', args: [50n], chainId: base.id });
  const receipt = useWaitForTransactionReceipt({ hash: write.data, chainId: base.id });
  const { refetch: refetchCount } = count;
  const { refetch: refetchRecent } = recent;
  useEffect(() => {
    // refresh once the signature is mined
    if (receipt.isSuccess) { refetchCount(); refetchRecent(); }
  }, [receipt.isSuccess, refetchCount, refetchRecent]);

  const sign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      if (chainId !== base.id) await switchChain.mutateAsync({ chainId: base.id });
      await write.mutateAsync({ address, abi: guestbookAbi, functionName: 'sign', args: [msg.trim()], chainId: base.id });
      setMsg('');
    } catch (x) {
      setErr((x as { shortMessage?: string }).shortMessage ?? (x as Error).message);
    }
  };

  const total = count.data !== undefined ? Number(count.data) : null;
  const injectedConnector = connectors[0];

  return (
    <table className="gb-table gb-chain" cellPadding={6}>
      <tbody>
        <tr><th>On-chain guestbook (Base)</th></tr>
        <tr>
          <td>
            <p className="gb-counter">
              Signatures on Base: <span className="gb-digits">{total === null ? '------' : String(total).padStart(6, '0')}</span>
              {' '}· contract <a href={`https://basescan.org/address/${address}`} target="_blank" rel="noopener">{short(address)}</a>
            </p>
            {!isConnected ? (
              <button onClick={() => injectedConnector && connect.mutate({ connector: injectedConnector })} disabled={!injectedConnector || connect.isPending}>
                {connect.isPending ? 'Connecting…' : 'Connect wallet to sign on Base'}
              </button>
            ) : (
              <form onSubmit={sign} className="gb-form">
                <p>Signed in as <b>{short(me ?? '')}</b> <button type="button" onClick={() => disconnect.mutate({})}>Disconnect</button></p>
                <label>Message (stored forever on Base):
                  <textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={280} rows={3} required />
                </label>
                <div className="gb-actions">
                  <button type="submit" disabled={write.isPending || receipt.isLoading || !msg.trim()}>
                    {write.isPending ? 'Confirm in wallet…' : receipt.isLoading ? 'Waiting for block…' : 'Sign on-chain'}
                  </button>
                </div>
              </form>
            )}
            {(err || connect.error) && <p className="gb-error">{err || connect.error?.message}</p>}
            {!injectedConnector && <p className="gb-loading">No browser wallet found.</p>}
          </td>
        </tr>
        {(recent.data ?? []).map((e, i) => (
          <tr key={`${e.signer}-${e.timestamp}-${i}`}>
            <td className="gb-msg">
              <b><a href={`https://basescan.org/address/${e.signer}`} target="_blank" rel="noopener">{short(e.signer)}</a></b>
              {' '}<small>{new Date(Number(e.timestamp) * 1000).toLocaleDateString()}</small>: {e.message}
            </td>
          </tr>
        ))}
        {recent.isError && <tr><td className="gb-error">Couldn’t read the contract from Base right now.</td></tr>}
      </tbody>
    </table>
  );
}

export default function OnchainGuestbook() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <Panel />
      </QueryClientProvider>
    </WagmiProvider>
  );
}
