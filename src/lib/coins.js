// Mirror of the server's coin list (api/_lib/cmc.js) for the editor UI.
export const COINS = [
  { id: 825, symbol: 'USDT', name: 'Tether', stable: true, decimals: 2,
    networks: ['Tron (TRC-20)', 'Ethereum (ERC-20)', 'BNB Chain (BEP-20)', 'Solana', 'Polygon'] },
  { id: 3408, symbol: 'USDC', name: 'USD Coin', stable: true, decimals: 2,
    networks: ['Ethereum (ERC-20)', 'Solana', 'Base', 'Polygon', 'Arbitrum'] },
  { id: 1, symbol: 'BTC', name: 'Bitcoin', decimals: 8, networks: ['Bitcoin'] },
  { id: 1027, symbol: 'ETH', name: 'Ethereum', decimals: 6, networks: ['Ethereum', 'Base', 'Arbitrum', 'Optimism'] },
  { id: 5426, symbol: 'SOL', name: 'Solana', decimals: 4, networks: ['Solana'] },
  { id: 1839, symbol: 'BNB', name: 'BNB', decimals: 5, networks: ['BNB Chain (BEP-20)'] },
];
export const COIN = Object.fromEntries(COINS.map((c) => [c.id, c]));
export const symbolOf = (id) => COIN[id]?.symbol || String(id);
