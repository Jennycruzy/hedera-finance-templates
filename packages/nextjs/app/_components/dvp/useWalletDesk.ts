"use client";

import { useCallback, useMemo, useState } from "react";
import type { Terms } from "./TradeTicket";
import { useHederaWallet } from "~~/hooks/scaffold-hbar/useHederaWallet";
import * as dvp from "~~/services/hedera/dvpClient";
import type { MarketSnapshot, TradeSnapshot, WalletRole } from "~~/services/hedera/types";
import { notification } from "~~/utils/scaffold-hbar/notification";

const WALLET_CONNECT_PROJECT_ID = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID ?? "";

const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

/**
 * Acting on the market, by the demo accounts or by the connected wallet. The tour and the Sandbox
 * share this so a wallet takes its side of a trade the same way on either view, and the connection
 * itself belongs to the header's one connect button.
 */
export function useWalletDesk(market: MarketSnapshot | null, setMarket: (market: MarketSnapshot) => void) {
  const wallet = useHederaWallet(WALLET_CONNECT_PROJECT_ID);
  const [role, setRole] = useState<WalletRole>("seller");
  const [busyPropose, setBusyPropose] = useState(false);
  const [busyScheduleId, setBusyScheduleId] = useState<string | null>(null);
  const [busyOnboard, setBusyOnboard] = useState(false);

  const propose = useCallback(
    async ({ quantity, price, buyerChoice, settlementMode, settlementDelay }: Terms, seller: "demo" | "wallet") => {
      setBusyPropose(true);
      try {
        const next =
          seller === "wallet"
            ? await dvp.completeWalletSellerPropose(
                await wallet.signAndExecute(
                  await dvp.prepareWalletSellerPropose(quantity, price, buyerChoice, settlementMode, settlementDelay),
                ),
              )
            : await dvp.proposeTrade(quantity, price, buyerChoice, settlementMode, settlementDelay);
        setMarket(next);
        notification.success(
          seller === "wallet"
            ? "Trade proposed. Your wallet signed as Seller."
            : "Trade proposed. The demo Seller signed.",
        );
      } catch (e) {
        notification.error(errorMessage(e));
      } finally {
        setBusyPropose(false);
      }
    },
    [wallet, setMarket],
  );

  const sign = useCallback(
    async (trade: TradeSnapshot) => {
      setBusyScheduleId(trade.scheduleId);
      try {
        const next = trade.buyerIsWallet
          ? await dvp.completeWalletBuyerSign(
              trade.scheduleId,
              await wallet.signAndExecute(await dvp.prepareWalletBuyerSign(trade.scheduleId)),
            )
          : await dvp.signTrade(trade.scheduleId);
        setMarket(next);
        const updated = next.trades.find(t => t.scheduleId === trade.scheduleId);
        if (updated?.status === "SETTLED") notification.success("Trade settled: both legs moved together.");
        else if (updated?.status === "REJECTED") notification.warning(`Trade rejected: ${updated.settlementResult}`);
        else if (updated?.status === "SCHEDULED") notification.success("Signed. Scheduled to settle at the set time.");
      } catch (e) {
        notification.error(errorMessage(e));
      } finally {
        setBusyScheduleId(null);
      }
    },
    [wallet, setMarket],
  );

  const cancel = useCallback(
    async (trade: TradeSnapshot) => {
      setBusyScheduleId(trade.scheduleId);
      try {
        const next = trade.sellerIsWallet
          ? await dvp.completeWalletSellerCancel(
              trade.scheduleId,
              await wallet.signAndExecute(await dvp.prepareWalletSellerCancel(trade.scheduleId)),
            )
          : await dvp.cancelTrade(trade.scheduleId);
        setMarket(next);
        notification.success("Trade cancelled.");
      } catch (e) {
        notification.error(errorMessage(e));
      } finally {
        setBusyScheduleId(null);
      }
    },
    [wallet, setMarket],
  );

  const onboard = useCallback(async () => {
    setBusyOnboard(true);
    try {
      // No transaction when the wallet already associated both tokens in its other role.
      const association = await dvp.prepareOnboardWallet(role, wallet.accountId);
      const transactionId = association ? await wallet.signAndExecute(association) : null;
      setMarket(await dvp.completeOnboardWallet(role, wallet.accountId, transactionId));
      notification.success("Wallet onboarded.");
    } catch (e) {
      notification.error(errorMessage(e));
    } finally {
      setBusyOnboard(false);
    }
  }, [wallet, role, setMarket]);

  const onboardedForRole =
    role === "seller"
      ? market?.walletSeller?.accountId === wallet.accountId
      : market?.walletBuyer?.accountId === wallet.accountId;

  // A trade either side of which is the wallet's is only actionable from the browser holding it.
  const canSign = useCallback(
    (trade: TradeSnapshot) =>
      trade.status === "PENDING" &&
      (!trade.buyerIsWallet || (wallet.accountId !== "" && wallet.accountId === market?.walletBuyer?.accountId)),
    [wallet.accountId, market?.walletBuyer?.accountId],
  );

  const canCancel = useCallback(
    (trade: TradeSnapshot) =>
      (trade.status === "PENDING" || trade.status === "SCHEDULED") &&
      (!trade.sellerIsWallet || (wallet.accountId !== "" && wallet.accountId === market?.walletSeller?.accountId)),
    [wallet.accountId, market?.walletSeller?.accountId],
  );

  const yourTurnTrade = useMemo(() => (market?.trades ?? []).find(canSign) ?? null, [market?.trades, canSign]);

  const walletState = useMemo(() => {
    if (!wallet.isConfigured) return "Connect HashPack to continue (set NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID first).";
    if (!wallet.isConnected) return "Connect HashPack in the header to continue.";
    if (!market) return "Set up the market, then onboard your wallet.";
    const onboarded = role === "seller" ? market.walletSeller : market.walletBuyer;
    if (onboarded && onboarded.accountId !== wallet.accountId) {
      return `Switch HashPack to ${onboarded.accountId}, the account onboarded as ${role === "seller" ? "Seller" : "Buyer"}, or onboard this one.`;
    }
    if (!onboardedForRole) return `Onboard your wallet to take the ${role === "seller" ? "Seller" : "Buyer"} role.`;
    if (role === "seller") {
      const pending = market.trades.find(t => t.sellerIsWallet && (t.status === "PENDING" || t.status === "SCHEDULED"));
      return pending ? "Waiting for the Buyer to sign." : "Propose a trade as Seller.";
    }
    const mine = market.trades.find(t => t.buyerIsWallet);
    if (!mine) return "Waiting for a trade to be proposed.";
    if (mine.status === "PENDING") return "Sign the trade as Buyer.";
    if (mine.status === "SETTLED") return "Trade settled. Propose another trade when ready.";
    if (mine.status === "REJECTED") return `Trade rejected (${mine.settlementResult}); nothing moved.`;
    return "Propose another trade when ready.";
  }, [wallet.isConfigured, wallet.isConnected, wallet.accountId, market, onboardedForRole, role]);

  return {
    wallet,
    role,
    setRole,
    walletState,
    walletSellerReady: market?.walletSeller != null && wallet.accountId === market.walletSeller.accountId,
    onboardDisabled: busyOnboard || !wallet.isConfigured || !wallet.isConnected || !market || onboardedForRole,
    busyPropose,
    busyScheduleId,
    busyOnboard,
    propose,
    sign,
    cancel,
    onboard,
    canSign,
    canCancel,
    yourTurnTrade,
  };
}
