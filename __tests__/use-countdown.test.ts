/**
 * Unit tests for the useCountdown hook.
 * Tests the countdown timer behavior, expiration detection, and formatting.
 *
 * Run: npx vitest run __tests__/use-countdown.test.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCountdown } from "../hooks/use-countdown";

describe("useCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should initialize with default values", () => {
    const { result } = renderHook(() => useCountdown());

    expect(result.current.timeLeft).toBe(0);
    expect(result.current.isExpired).toBe(false);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.formatted).toBe("00:00");
  });

  it("should start countdown when given an expiry time", () => {
    const { result } = renderHook(() => useCountdown());

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 min

    act(() => {
      result.current.start(expiresAt);
    });

    expect(result.current.isRunning).toBe(true);
    expect(result.current.timeLeft).toBeGreaterThanOrEqual(299);
    expect(result.current.timeLeft).toBeLessThanOrEqual(300);
    expect(result.current.minutes).toBe(4);
    expect(result.current.seconds).toBeGreaterThanOrEqual(59);
  });

  it("should format time correctly as MM:SS", () => {
    const { result } = renderHook(() => useCountdown());

    const expiresAt = new Date(Date.now() + 3 * 60 * 1000 + 30 * 1000).toISOString(); // 3:30

    act(() => {
      result.current.start(expiresAt);
    });

    // Should show something like "03:29" or "03:30"
    expect(result.current.formatted).toMatch(/^0[23]:\d{2}$/);
  });

  it("should count down over time", () => {
    const { result } = renderHook(() => useCountdown());

    const expiresAt = new Date(Date.now() + 60 * 1000).toISOString(); // 1 min

    act(() => {
      result.current.start(expiresAt);
    });

    const initialTime = result.current.timeLeft;

    act(() => {
      vi.advanceTimersByTime(10_000); // 10 seconds
    });

    expect(result.current.timeLeft).toBeLessThan(initialTime);
    expect(result.current.isRunning).toBe(true);
  });

  it("should expire when time runs out", () => {
    const { result } = renderHook(() => useCountdown());

    const expiresAt = new Date(Date.now() + 3_000).toISOString(); // 3 seconds

    act(() => {
      result.current.start(expiresAt);
    });

    expect(result.current.isExpired).toBe(false);

    act(() => {
      vi.advanceTimersByTime(4_000); // 4 seconds
    });

    expect(result.current.isExpired).toBe(true);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.timeLeft).toBe(0);
  });

  it("should immediately expire if given a past time", () => {
    const { result } = renderHook(() => useCountdown());

    const expiresAt = new Date(Date.now() - 1000).toISOString(); // 1 second ago

    act(() => {
      result.current.start(expiresAt);
    });

    expect(result.current.isExpired).toBe(true);
    expect(result.current.timeLeft).toBe(0);
  });

  it("should reset correctly", () => {
    const { result } = renderHook(() => useCountdown());

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    act(() => {
      result.current.start(expiresAt);
    });

    expect(result.current.isRunning).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.isRunning).toBe(false);
    expect(result.current.isExpired).toBe(false);
    expect(result.current.timeLeft).toBe(0);
    expect(result.current.formatted).toBe("00:00");
  });
});
