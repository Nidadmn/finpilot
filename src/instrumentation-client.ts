import { enableMocking } from "@/mocks/enable-mocking";

// Start the mock service worker as early as possible. This is fire-and-forget:
// Next.js does not wait for it, but the api client awaits the same promise
// before every request, so no request can slip past the mock.
void enableMocking();
