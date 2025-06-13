import { formatUnits, parseUnits } from "viem";

export interface Token {
  symbol: string;
  name: string;
  contractAddress: `0x${string}`;
  decimals: number;
}

// Common tokens with their contract addresses and decimals
export const TOKENS: Record<string, Token> = {
  ETH: {
    symbol: "ETH",
    name: "Ether",
    contractAddress:
      "0x0000000000000000000000000000000000000000" as `0x${string}`,
    decimals: 18,
  },
  WLD: {
    symbol: "WLD",
    name: "Worldcoin",
    // Base Sepolia contract address for WLD - would need to be updated for mainnet
    contractAddress:
      "0xde53740022578fef1b25ab95065374d7a2f5268a" as `0x${string}`,
    decimals: 18,
  },
  USDC: {
    symbol: "USDC",
    name: "USD Coin",
    // Base Sepolia contract address for USDC - would need to be updated for mainnet
    contractAddress:
      "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as `0x${string}`,
    decimals: 6,
  },
};

// ERC20 ABI for common token operations
export const ERC20_ABI = [
  {
    constant: true,
    inputs: [{ name: "_owner", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "balance", type: "uint256" }],
    type: "function",
  },
  {
    constant: false,
    inputs: [
      { name: "_to", type: "address" },
      { name: "_value", type: "uint256" },
    ],
    name: "transfer",
    outputs: [{ name: "success", type: "bool" }],
    type: "function",
  },
  {
    constant: true,
    inputs: [],
    name: "decimals",
    outputs: [{ name: "", type: "uint8" }],
    type: "function",
  },
] as const;

// Parse a human-readable token amount to the smallest token unit (e.g., wei for ETH)
export const parseTokenAmount = (
  amount: string,
  tokenSymbol: string
): bigint => {
  const token = TOKENS[tokenSymbol];
  if (!token) throw new Error(`Unsupported token: ${tokenSymbol}`);
  return parseUnits(amount, token.decimals);
};

// Format a token amount from the smallest unit to a human-readable form
export const formatTokenAmount = (
  amount: bigint,
  tokenSymbol: string
): string => {
  const token = TOKENS[tokenSymbol];
  if (!token) throw new Error(`Unsupported token: ${tokenSymbol}`);
  return formatUnits(amount, token.decimals);
};

// Check if a token symbol is supported
export const isValidToken = (tokenSymbol: string): boolean =>
  Object.keys(TOKENS).includes(tokenSymbol);
