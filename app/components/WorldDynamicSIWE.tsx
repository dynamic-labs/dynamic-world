"use client";

import { generateMessageToSign } from "@dynamic-labs/multi-wallet";
import { VerifyRequestFromJSON } from "@dynamic-labs/sdk-api-core";
import {
  useRefreshUser,
  useDynamicContext,
} from "@dynamic-labs/sdk-react-core";
import { MiniKit } from "@worldcoin/minikit-js";
import { FC, useState } from "react";
import { DYNAMIC_ENVIRONMENT_ID, dynamicApi } from "@/lib/utils";

const WorldDynamicSIWE: FC = () => {
  const refreshUser = useRefreshUser();
  const { user, primaryWallet } = useDynamicContext();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [siweData, setSiweData] = useState<any>(null);

  const safeStringify = (obj: unknown): string => {
    const seen = new WeakSet();
    return JSON.stringify(
      obj,
      (_, value) => {
        if (typeof value === "object" && value !== null) {
          if (seen.has(value)) {
            return "[Circular]";
          }
          seen.add(value);
        }
        return value;
      },
      2
    );
  };

  const storeNonce = (nonce: string) => {
    localStorage.setItem("dynamic_nonce", JSON.stringify({ value: nonce }));
  };

  const consumeNonce = () => {
    const nonceString = localStorage.getItem("dynamic_nonce");
    if (nonceString) {
      const nonceObject = JSON.parse(nonceString);
      const nonce = nonceObject.value;
      localStorage.removeItem("dynamic_nonce");
      return nonce;
    }
    return null;
  };

  const generateDynamicNonce = async (): Promise<string> => {
    const options = { method: "GET" };

    const response = await fetch(
      `https://app.dynamicauth.com/api/v0/sdk/${DYNAMIC_ENVIRONMENT_ID}/nonce`,
      options
    );
    const data = await response.json();
    return data.nonce;
  };

  const callVerifyUser = async (
    messageToSign: string,
    address: string,
    signedMessage: string
  ) => {
    const verifyRequest = VerifyRequestFromJSON({
      chain: "EVM",
      messageToSign,
      network: "1",
      publicWalletAddress: address,
      signedMessage,
      walletName: "worldcoin",
      walletProvider: "browserExtension",
    });

    try {
      const response = await dynamicApi().verify({
        environmentId: DYNAMIC_ENVIRONMENT_ID,
        verifyRequest,
      });

      window.localStorage.setItem(
        "dynamic_authentication_token",
        JSON.stringify(response.jwt)
      );
      window.localStorage.setItem(
        "dynamic_min_authentication_token",
        JSON.stringify(response.jwt)
      );

      return response;
    } catch (error) {
      console.error("Verify error:", error);
      throw error;
    }
  };

  const handleWorldcoinSIWE = async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (!primaryWallet) {
        throw new Error("No wallet connected. Please connect a wallet first.");
      }

      const dynamicNonce = await generateDynamicNonce();
      storeNonce(dynamicNonce);

      const { finalPayload } = await MiniKit.commandsAsync.walletAuth({
        nonce: dynamicNonce,
      });

      if (!finalPayload) {
        throw new Error("No payload received from Worldcoin wallet auth");
      }

      const address = primaryWallet.address;
      const nonce = consumeNonce();

      const messageToSign = generateMessageToSign({
        blockchain: "EVM",
        chainId: 1,
        domain: window.location.host,
        nonce,
        publicKey: address,
        requestId: DYNAMIC_ENVIRONMENT_ID,
        uri: window.location.href,
      });

      if (typeof messageToSign !== "string") {
        throw new Error("Failed to generate message to sign");
      }

      const signature = await primaryWallet.signMessage(messageToSign);

      if (!signature) {
        throw new Error("Failed to get signature");
      }

      const verifyResponse = await callVerifyUser(
        messageToSign,
        address,
        signature
      );

      await refreshUser();

      setSiweData({
        message: messageToSign,
        signature,
        address,
        verifyResponse,
        worldcoinPayload: JSON.parse(safeStringify(finalPayload)),
        walletSource: primaryWallet.connector?.name || "Unknown",
        connectedDynamic: true,
      });
    } catch (err) {
      console.error("SIWE error:", err);
      setError(
        err instanceof Error ? err.message : "SIWE authentication failed"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="world-dynamic-siwe p-4 max-w-2xl mx-auto">
      <h3 className="text-xl font-bold mb-4">Worldcoin + Dynamic SIWE</h3>

      {error && (
        <div className="error-message bg-red-50 text-red-600 p-3 rounded mb-4">
          <p>Error: {error}</p>
        </div>
      )}

      <div className="button-group mb-4">
        <button
          onClick={handleWorldcoinSIWE}
          disabled={isLoading || !primaryWallet}
          className="siwe-button bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
        >
          {isLoading
            ? "Authenticating..."
            : primaryWallet
            ? "Sign-In With Ethereum (Worldcoin)"
            : "Connect Wallet First"}
        </button>
      </div>

      {siweData && (
        <div className="siwe-data bg-gray-50 p-4 rounded">
          <h4 className="text-lg font-semibold mb-3">SIWE Data</h4>
          {siweData.walletSource && (
            <div className="wallet-info mb-4">
              <div className="wallet-source mb-2">
                <strong>Wallet Source:</strong> {siweData.walletSource}
              </div>
              {siweData.connectedDynamic && (
                <div className="wallet-dynamic-status mb-2">
                  <strong>Connected via Dynamic:</strong>{" "}
                  {siweData.connectedDynamic}
                </div>
              )}
              <div className="wallet-address mb-2">
                <strong>Address:</strong> {siweData.address.substring(0, 8)}
                ...
                {siweData.address.substring(siweData.address.length - 6)}
              </div>
            </div>
          )}
          <pre className="bg-white p-3 rounded overflow-x-auto text-sm">
            {safeStringify(siweData)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default WorldDynamicSIWE;
