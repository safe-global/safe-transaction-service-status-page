import { renderHook, waitFor, act } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";

import useApi from "src/hooks/useApi";

// Like axios, the call rejects when its signal is aborted, unless ignoresAbort is set
function createDeferredApiCall<T>({ ignoresAbort = false } = {}) {
  let resolveApiCall: (value: T) => void = () => {};
  let rejectApiCall: (error: unknown) => void = () => {};
  const apiCall = vi.fn<(signal: AbortSignal) => Promise<T>>(
    (signal) =>
      new Promise<T>((resolve, reject) => {
        resolveApiCall = resolve;
        rejectApiCall = reject;
        if (!ignoresAbort) {
          signal.addEventListener("abort", () =>
            reject(new DOMException("canceled", "AbortError")),
          );
        }
      }),
  );
  return {
    apiCall,
    resolve: (value: T) => resolveApiCall(value),
    reject: (error: unknown) => rejectApiCall(error),
  };
}

describe("useApi without polling", () => {
  test("is loading until the api call resolves", async () => {
    /** Starts loading, then returns the data of the resolved call. */
    const chainsCall = createDeferredApiCall<string[]>();

    const { result } = renderHook(() => useApi(chainsCall.apiCall));

    expect(result.current).toEqual({ isLoading: true, data: undefined });

    await act(async () => chainsCall.resolve(["1", "10"]));

    expect(result.current).toEqual({ isLoading: false, data: ["1", "10"] });
    expect(chainsCall.apiCall).toHaveBeenCalledTimes(1);
  });

  test("is loading again when the api call changes", async () => {
    /** A new apiCall (e.g. another config service url) shows the loader until it resolves. */
    const firstCall = createDeferredApiCall<string>();
    const secondCall = createDeferredApiCall<string>();

    const { result, rerender } = renderHook(({ apiCall }) => useApi(apiCall), {
      initialProps: { apiCall: firstCall.apiCall },
    });
    await act(async () => firstCall.resolve("first"));
    expect(result.current).toEqual({ isLoading: false, data: "first" });

    rerender({ apiCall: secondCall.apiCall });
    expect(result.current.isLoading).toBe(true);

    await act(async () => secondCall.resolve("second"));
    expect(result.current).toEqual({ isLoading: false, data: "second" });
  });

  test("ignores an old call that resolves after the api call changed", async () => {
    /** A slow old call that ignores the abort must not replace the new data or keep the loader on. */
    const slowOldCall = createDeferredApiCall<string>({ ignoresAbort: true });
    const newCall = createDeferredApiCall<string>();

    const { result, rerender } = renderHook(({ apiCall }) => useApi(apiCall), {
      initialProps: { apiCall: slowOldCall.apiCall },
    });
    rerender({ apiCall: newCall.apiCall });

    await act(async () => newCall.resolve("new"));
    await act(async () => slowOldCall.resolve("old"));

    expect(result.current).toEqual({ isLoading: false, data: "new" });
  });

  test("stops loading with no data when the api call fails", async () => {
    /** A failed call ends the loading state and clears the data. */
    const failingCall = createDeferredApiCall<string>();
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useApi(failingCall.apiCall));
    await act(async () => failingCall.reject(new Error("network down")));

    expect(result.current).toEqual({ isLoading: false, data: undefined });
    consoleWarn.mockRestore();
  });

  test("aborts the pending call on unmount", () => {
    /** The AbortSignal given to the api call is aborted when the component unmounts. */
    const pendingCall = createDeferredApiCall<string>();

    const { unmount } = renderHook(() => useApi(pendingCall.apiCall));
    const signal = pendingCall.apiCall.mock.calls[0][0];
    expect(signal.aborted).toBe(false);

    unmount();
    expect(signal.aborted).toBe(true);
  });
});

describe("useApi with polling", () => {
  test("keeps the last data and does not show loading when the api call changes", async () => {
    /** Polling rows keep showing the last status while the new apiCall loads. */
    const firstCall = createDeferredApiCall<string>();
    const secondCall = createDeferredApiCall<string>();

    const { result, rerender, unmount } = renderHook(
      ({ apiCall }) => useApi(apiCall, 60_000),
      { initialProps: { apiCall: firstCall.apiCall } },
    );
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(firstCall.apiCall).toHaveBeenCalled());
    await act(async () => firstCall.resolve("first"));
    expect(result.current).toEqual({ isLoading: false, data: "first" });

    rerender({ apiCall: secondCall.apiCall });
    expect(result.current).toEqual({ isLoading: false, data: "first" });

    await waitFor(() => expect(secondCall.apiCall).toHaveBeenCalled());
    await act(async () => secondCall.resolve("second"));
    expect(result.current).toEqual({ isLoading: false, data: "second" });

    unmount();
  });

  test("keeps the last data when the call in flight is aborted by an api call change", async () => {
    /** Removing the old polling task aborts its request; that abort error must not clear the data. */
    const firstCall = createDeferredApiCall<string>();
    const secondCall = createDeferredApiCall<string>();
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result, rerender, unmount } = renderHook(
      ({ apiCall }) => useApi(apiCall, 200),
      { initialProps: { apiCall: firstCall.apiCall } },
    );
    await waitFor(() => expect(firstCall.apiCall).toHaveBeenCalledTimes(1));
    await act(async () => firstCall.resolve("first"));

    // Wait for the next poll, which stays in flight
    await waitFor(() => expect(firstCall.apiCall).toHaveBeenCalledTimes(2));

    await act(async () => rerender({ apiCall: secondCall.apiCall }));
    expect(firstCall.apiCall.mock.calls[1][0].aborted).toBe(true);
    expect(result.current).toEqual({ isLoading: false, data: "first" });
    expect(consoleWarn).not.toHaveBeenCalled();

    unmount();
    consoleWarn.mockRestore();
  });
});
