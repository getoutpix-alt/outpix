import './polyfills.js'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { PrivyProvider, usePrivy, useWallets } from '@privy-io/react-auth'
import { defineChain, toHex } from 'viem'

export const robinhood = defineChain({
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.mainnet.chain.robinhood.com'] } },
  blockExplorers: { default: { name: 'Blockscout', url: 'https://robinhoodchain.blockscout.com' } }
})

const APP_ID = import.meta.env.VITE_PRIVY_APP_ID || ''
const short = a => a ? a.slice(0, 6) + '…' + a.slice(-4) : ''
const toast = msg => {
  const t = document.getElementById('toast'); if (!t) return
  t.textContent = msg; t.classList.add('on')
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2400)
}

// Backup for wallets that were created at sign-in. Privy shows the private key and seed phrase in its own isolated frame,
// so they never reach Outpix code or servers. Outpix does not store, read or log them.
function Backup({ address, onClose, onShow }) {
  const ref = useRef(null)
  const [safe, setSafe] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.open && d.close() }, [])
  const show = async () => {
    if (!safe || busy) return
    setBusy(true); ref.current.close() // our dialog would cover the key window
    try { await onShow() } catch { toast('The backup window did not open. Try again.') }
    onClose()
  }
  return (
    <dialog className="wback" ref={ref} aria-labelledby="wbackt" onCancel={onClose} onClick={e => e.target === ref.current && onClose()}>
      <div className="wbin">
        <h2 id="wbackt">Back up your wallet</h2>
        <p>Next you can copy the private key or seed phrase of the wallet made for you at sign-in. With it you can open the same wallet in MetaMask, Rabby or another wallet app.</p>
        <p className="wbaddr">{address}</p>
        <ul>
          <li>Anyone who has the key or phrase can take everything in this wallet. It cannot be reset.</li>
          <li>Write it down or keep it in a password manager. No screenshots, no chats, no notes in the cloud.</li>
          <li>Outpix never sees it, never saves it, and will never ask you for it.</li>
        </ul>
        <label className="wbok"><input type="checkbox" checked={safe} onChange={e => setSafe(e.target.checked)} /><span>I am alone, and nobody asked me to do this.</span></label>
        <div className="wbb"><button className="btn btn-o" onClick={onClose}>Cancel</button><button className="btn btn-w" disabled={!safe || busy} onClick={show}>Show my keys</button></div>
      </div>
    </dialog>
  )
}

function Button() {
  const { ready, authenticated, login, logout, user, getAccessToken, exportWallet } = usePrivy()
  const { wallets } = useWallets()
  const [open, setOpen] = useState(false)
  const [backup, setBackup] = useState(false)
  const box = useRef(null)
  const addr = wallets[0]?.address || user?.wallet?.address
  const made = user?.linkedAccounts?.find(a => a.type === 'wallet' && String(a.walletClientType).startsWith('privy') && a.chainType === 'ethereum' && !a.imported)?.address

  useEffect(() => {
    const f = e => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('click', f); return () => document.removeEventListener('click', f)
  }, [])
  useEffect(() => { window.outpixAuth = { ready, authenticated, login, getToken: getAccessToken }; document.dispatchEvent(new CustomEvent('outpix:auth', { detail: { ready, authenticated } })) }, [ready, authenticated, login, getAccessToken])
  useEffect(() => {
    const w = wallets.find(x => x.address?.toLowerCase() === addr?.toLowerCase()) || wallets[0]
    window.outpixWalletApi = authenticated && w ? {
      address: w.address,
      async sign(msg) { const p = await w.getEthereumProvider(); return p.request({ method: 'personal_sign', params: [toHex(msg), w.address] }) },
      async send(tx) { try { await w.switchChain(4663) } catch {} const p = await w.getEthereumProvider(); return p.request({ method: 'eth_sendTransaction', params: [{ from: w.address, ...tx }] }) }
    } : null
  }, [authenticated, wallets, addr])
  useEffect(() => { window.outpixWallet = authenticated ? addr : null; document.dispatchEvent(new CustomEvent('outpix:wallet', { detail: window.outpixWallet })) }, [authenticated, addr])

  if (!ready) return <button className="btn btn-w btn-sm wbtn" disabled>Loading…</button>
  if (!authenticated) return <button className="btn btn-w btn-sm wbtn" onClick={login}>Connect</button>
  return (
    <div className="wmenu" ref={box}>
      <button className="btn btn-o btn-sm wbtn" onClick={() => setOpen(!open)}><span className="wdot" />{addr ? short(addr) : (user?.email?.address || 'Signed in')}</button>
      {open && <div className="wdrop">
        {user?.email?.address && <div className="wrow mu">{user.email.address}</div>}
        {addr && <button className="wrow" onClick={() => { navigator.clipboard?.writeText(addr); toast('Address copied'); setOpen(false) }}>Copy address</button>}
        {addr && <a className="wrow" href={`https://robinhoodchain.blockscout.com/address/${addr}`} target="_blank" rel="noreferrer">View on explorer</a>}
        {made && <button className="wrow" onClick={() => { setOpen(false); setBackup(true) }}>Back up wallet</button>}
        <button className="wrow" onClick={() => { setOpen(false); logout() }}>Disconnect</button>
      </div>}
      {backup && made && <Backup address={made} onClose={() => setBackup(false)} onShow={() => exportWallet({ address: made })} />}
    </div>
  )
}

function Placeholder() {
  return <button className="btn btn-w btn-sm wbtn" onClick={() => toast('Wallet login opens soon.')}>Connect</button>
}

const el = document.getElementById('wallet')
if (el) createRoot(el).render(APP_ID ? (
  <PrivyProvider appId={APP_ID} config={{
    loginMethods: ['email', 'google', 'twitter', 'wallet'],
    appearance: { theme: 'dark', accentColor: '#FFFFFF', logo: 'https://outpix.vercel.app/logo.svg', walletChainType: 'ethereum-only', showWalletLoginFirst: false },
    embeddedWallets: { ethereum: { createOnLogin: 'users-without-wallets' } },
    defaultChain: robinhood,
    supportedChains: [robinhood]
  }}><Button /></PrivyProvider>
) : <Placeholder />)
