import { createConfig, http } from "wagmi";
import { worldchain, worldchainSepolia } from "wagmi/chains";

export const config = createConfig({
  chains: [worldchainSepolia, worldchain],
  multiInjectedProviderDiscovery: false,
  ssr: true,
  transports: {
    [worldchain.id]: http(),
    [worldchainSepolia.id]: http(),
  },
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
