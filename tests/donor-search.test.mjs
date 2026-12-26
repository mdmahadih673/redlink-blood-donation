import assert from "node:assert/strict";
import { test } from "node:test";
import { createDonorSearchUrl } from "../src/lib/fetching/donors/search-request.mjs";

const baseUrl = "https://api.redlink.example";

test("initial donor directory state does not create a search request", () => {
  assert.equal(createDonorSearchUrl(baseUrl, {
    submitted: false,
    page: 1,
    search: "",
    bloodGroup: "",
    district: "",
    upazila: "",
    availability: "",
  }), null);
});

test("search submission includes all filters and the requested page", () => {
  const requestUrl = createDonorSearchUrl(baseUrl, {
    submitted: true,
    page: 2,
    search: "  Mahadi Hasan  ",
    bloodGroup: "A+",
    district: "Dhaka",
    upazila: "Dhamrai",
    availability: "true",
  });

  assert.ok(requestUrl);
  const url = new URL(requestUrl);
  assert.equal(url.pathname, "/api/v1/users/search");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("limit"), "5");
  assert.equal(url.searchParams.get("search"), "Mahadi Hasan");
  assert.equal(url.searchParams.get("bloodGroup"), "A+");
  assert.equal(url.searchParams.get("district"), "Dhaka");
  assert.equal(url.searchParams.get("upazila"), "Dhamrai");
  assert.equal(url.searchParams.get("donationAvailability"), "true");
});
