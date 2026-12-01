"use client";

import { useRef, useState } from "react";
import { ArrowTopRightOnSquareIcon, ChevronDownIcon, PowerIcon } from "@heroicons/react/24/outline";
import { useOutsideClick } from "~~/hooks/scaffold-hbar";
import { useHederaWallet } from "~~/hooks/scaffold-hbar/useHederaWallet";
import { notification } from "~~/utils/scaffold-hbar/notification";

const WALLET_CONNECT_PROJECT_ID = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID ?? "";
const HASHSCAN_TESTNET = "https://hashscan.io/testnet";

/**
 * The header's one connect control, in the slot the scaffold's RainbowKit button normally takes.
 * This app has no EVM signing: every signature is HashPack's over WalletConnect, so an EVM connect
 * button here would offer a wallet that cannot sign anything and cannot be onboarded into a market.
 */
export const HederaConnectButton = () => {
  const wallet = useHederaWallet(WALLET_CONNECT_PROJECT_ID);
  const [busy, setBusy] = useState(false);
  const dropdownRef = useRef<HTMLDetailsElement>(null);
  useOutsideClick(dropdownRef, () => dropdownRef.current?.removeAttribute("open"));

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      notification.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  if (!wallet.isConnected) {
    return (
      <button
        id="connect-hashpack"
        type="button"
        className="btn btn-primary btn-sm"
        disabled={!wallet.isConfigured || busy}
        title={wallet.isConfigured ? undefined : "Set NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID to connect HashPack."}
        onClick={() => void run(wallet.connect)}
      >
        {busy ? "Connecting…" : "Connect HashPack"}
      </button>
    );
  }

  return (
    <>
      <div className="flex flex-col items-end mr-2 leading-tight">
        <span id="wallet-account-id" className="text-sm font-medium">
          {wallet.accountId}
        </span>
        <span className="text-xs text-base-content/60">Hedera testnet</span>
      </div>
      <details ref={dropdownRef} className="dropdown dropdown-end leading-3">
        <summary id="connect-hashpack" className="btn btn-secondary btn-sm shadow-md dropdown-toggle gap-1">
          HashPack
          <ChevronDownIcon className="h-6 w-4" />
        </summary>
        <ul className="dropdown-content menu z-2 p-2 mt-2 shadow-center shadow-accent bg-base-200 rounded-box gap-1">
          <li>
            <a
              className="h-8 btn-sm rounded-xl! flex gap-3 py-3"
              href={`${HASHSCAN_TESTNET}/account/${encodeURIComponent(wallet.accountId)}`}
              target="_blank"
              rel="noreferrer"
            >
              <ArrowTopRightOnSquareIcon className="h-6 w-4" />
              <span className="whitespace-nowrap">View on HashScan</span>
            </a>
          </li>
          <li>
            <button
              id="disconnect-hashpack"
              type="button"
              className="h-8 btn-sm rounded-xl! flex gap-3 py-3 text-error"
              disabled={busy}
              onClick={() => void run(wallet.disconnect)}
            >
              <PowerIcon className="h-6 w-4" />
              <span className="whitespace-nowrap">{busy ? "Disconnecting…" : "Disconnect"}</span>
            </button>
          </li>
        </ul>
      </details>
    </>
  );
};
