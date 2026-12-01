import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAIN_ID } from '../../src/domain.ts';
import type { Hex, WalletProvider } from '../../src/domain.ts';
import { guardWalletSend, observeWallets, requestWalletAccess, requireWalletPermission, walletErrorCode } from '../../src/wallet.ts';

const account = ('0x' + '1'.repeat(40)) as Hex;
const destination = ('0x' + '2'.repeat(40)) as Hex;
const tx = ('0x' + 'a'.repeat(64)) as Hex;
const wallet = { account, chain: CHAIN_ID };

test('EIP-6963 discovers distinct providers without selecting window.ethereum', () => {
  const metaMask = { async request() {} };
  const brave = { async request() {} };
  const browser = Object.assign(new EventTarget(), { ethereum: brave, setTimeout, clearTimeout });
  browser.addEventListener('eip6963:requestProvider', () => {
    browser.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: {
      info: { name: 'MetaMask', uuid: 'a1153767-b18e-4dc9-b3ab-5a83aa42d1f2' }, provider: metaMask,
    } }));
    browser.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: {
      info: { name: 'Brave Wallet', uuid: 'b1153767-b18e-4dc9-b3ab-5a83aa42d1f2' }, provider: brave,
    } }));
  });
  let observed: unknown;
  const stop = observeWallets(browser as unknown as Window, (providers) => { observed = providers; });
  stop();
  assert.deepEqual(observed, [
    { id: 'a1153767-b18e-4dc9-b3ab-5a83aa42d1f2', name: 'MetaMask', provider: metaMask },
    { id: 'b1153767-b18e-4dc9-b3ab-5a83aa42d1f2', name: 'Brave Wallet', provider: brave },
  ]);
});

test('a viem-wrapped 4100 is recognized and reauthorization uses the selected provider', async () => {
  assert.equal(walletErrorCode(new Error('wallet RPC failed', { cause: { code: 4100 } })), 4100);
  const requests: string[] = [];
  const provider: WalletProvider = { async request(args) {
    requests.push(args.method);
    if (args.method === 'wallet_requestPermissions') {
      assert.deepEqual(args.params, [{ eth_accounts: {} }]);
      return [{ parentCapability: 'eth_accounts' }];
    }
    return args.method === 'eth_accounts' ? [account] : '0xf22f';
  } };
  assert.deepEqual(await requestWalletAccess(provider, true), wallet);
  assert.deepEqual(requests, ['wallet_requestPermissions', 'eth_accounts', 'eth_chainId']);
});

test('the signing guard checks grant context and forwards the reviewed transaction exactly once', async () => {
  let permit = false;
  let providerAccount = account;
  const sent: unknown[][] = [];
  const captured: Hex[] = [];
  const provider: WalletProvider = { async request({ method, params }) {
    if (method === 'eth_accounts') return [providerAccount];
    if (method === 'eth_chainId') return '0xf22f';
    assert.equal(method, 'eth_sendTransaction');
    sent.push(params ?? []);
    return tx;
  } };
  const signer = guardWalletSend({ provider, wallet, destination, permitted: () => permit,
    broadcast: (hash) => captured.push(hash) });
  const request = { method: 'eth_sendTransaction', params: [{ from: account, to: destination, chainId: '0xf22f', data: '0x12' }] };
  await assert.rejects(signer.request(request), /explicitly reviewed/);
  permit = true;
  await assert.rejects(signer.request({ method: 'personal_sign' }), /explicitly reviewed/);
  await assert.rejects(signer.request({ ...request, params: [{ from: account, to: destination, chainId: '0x1' }] }), /does not match/);
  providerAccount = destination;
  await assert.rejects(signer.request(request), /wallet changed/);
  providerAccount = account;
  const results = await Promise.allSettled([signer.request(request), signer.request(request)]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.deepEqual(sent, [request.params]);
  assert.deepEqual(captured, [tx]);
});

test('a supported wallet with no account grant must reauthorize before fee review', async () => {
  await assert.rejects(requireWalletPermission({ async request() { return []; } }),
    (error) => walletErrorCode(error) === 4100);
  await requireWalletPermission({ async request() { return [{ parentCapability: 'eth_accounts' }]; } });
});
