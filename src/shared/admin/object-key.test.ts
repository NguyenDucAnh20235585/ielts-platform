import { describe, expect, it } from "vitest";
import { isValidObjectKey } from "./object-key";

describe("isValidObjectKey", () => {
  it.each([
    "tests/listening/v1/section-1.mp3",
    "Cambridge 21 - Test 1.mp3",
    "listening/cambridge-21/Cambridge 21 - Test 1.mp3",
    "listening/cambridge-21/Cambridge 21 - Test 2.mp3",
    "listening/cambridge-21/Cambridge 21 - Test 3.mp3",
    "listening/cambridge-21/Cambridge 21 - Test 4.mp3",
    "listening/\u0110\u1ec1 thi s\u1ed1 1.mp3",
    "images/Map (Part 2).png",
    "audio/Test..1.mp3",
    "audio/A&B #1 + 100%.mp3",
    "audio/it's a test.mp3",
    "audio/\u{1F3A7}.mp3",
    "a".repeat(500),
  ])("accepts %j", (key) => {
    expect(isValidObjectKey(key)).toBe(true);
  });

  it.each([
    "",
    " ",
    " audio.mp3",
    "audio.mp3 ",
    "/audio/test.mp3",
    "//example.com/audio.mp3",
    "https://example.com/audio.mp3",
    "http://example.com/audio.mp3",
    "file:///audio.mp3",
    "C:/audio/test.mp3",
    "C:\\audio\\test.mp3",
    "audio\\test.mp3",
    "../audio.mp3",
    "audio/../test.mp3",
    "audio/./test.mp3",
    "audio//test.mp3",
    "audio/",
    "audio/ /test.mp3",
    ".",
    "..",
    "audio/\nfile.mp3",
    "audio/\rfile.mp3",
    "audio/\tfile.mp3",
    "audio/\u0000file.mp3",
    "audio/\u007ffile.mp3",
    "audio/\u2028file.mp3",
    "audio/\ud800file.mp3",
    "a".repeat(501),
  ])("rejects %j", (key) => {
    expect(isValidObjectKey(key)).toBe(false);
  });
});
