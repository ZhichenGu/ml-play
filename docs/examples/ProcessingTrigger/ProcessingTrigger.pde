// Processing Java mode. Install oscP5 via Sketch > Import Library.
import oscP5.*;

OscP5 receiver;
volatile int lastTrigger = -2000;
volatile String lastMessage = "Waiting for a trigger";

void setup() {
  size(560, 320);
  receiver = new OscP5(this, 9000);
  textAlign(CENTER, CENTER);
}

void draw() {
  background(22, 29, 38);
  float pulse = constrain(1 - (millis() - lastTrigger) / 450.0, 0, 1);
  noStroke();
  fill(80 + 150 * pulse, 175, 210);
  circle(width / 2, height / 2 - 20, 64 + 100 * pulse);
  fill(245);
  text(lastMessage, width / 2, height - 48);
}

void oscEvent(OscMessage message) {
  if (!message.checkAddrPattern("/platform/trigger")) return;
  String value;
  if (message.checkTypetag("s")) value = triggerText(message.get(0).stringValue());
  else if (message.checkTypetag("i")) value = str(message.get(0).intValue());
  else if (message.checkTypetag("f")) value = str(message.get(0).floatValue());
  else return;
  lastMessage = message.typetag() + "   " + value;
  lastTrigger = millis();
}

// oscP5 0.9.9 casts signed UTF-8 bytes to Java chars. Only repair that
// representation when the bytes round-trip, leaving decoded text untouched.
String triggerText(String value) {
  byte[] bytes = new byte[value.length()];
  boolean signedBytes = false;
  for (int i = 0; i < value.length(); i++) {
    char c = value.charAt(i);
    if (c > 127 && c < 0xFF80) return value;
    if (c >= 0xFF80) signedBytes = true;
    bytes[i] = (byte)c;
  }
  if (!signedBytes) return value;
  String decoded = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
  return java.util.Arrays.equals(bytes, decoded.getBytes(java.nio.charset.StandardCharsets.UTF_8)) ? decoded : value;
}
