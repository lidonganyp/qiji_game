package cn.qiji.idle;

public final class EndpointTest {
    private static void check(boolean result) {
        if (!result) throw new AssertionError();
    }

    public static void main(String[] args) {
        String host = "https://play.example.org";
        Endpoint app = Endpoint.parse("HTTPS://PLAY.EXAMPLE.ORG:443/idle.html", false);
        check(app != null && host.equals(app.origin));
        for (String address : new String[]{"localhost", "127.0.0.1", "10.0.2.2", "172.16.0.2", "192.168.1.18"}) {
            check(Endpoint.parse("http://" + address + ":3001/", true) != null);
            check(Endpoint.parse("http://" + address + ":3001/", false) == null);
        }
        for (String bad : new String[]{"http://example.org", "http://192.167.1.1", "http://172.32.1.1",
                "http://10.0.0.2.example.org", "http://010.0.0.1", "https://user@example.org",
                "https://example.org:65536", "https://example.org/other", "https://example.org/?key=x",
                "file:///idle.html", "javascript:void(0)", ""}) {
            check(Endpoint.parse(bad, true) == null);
        }
        check(app.allows(host + "/idle.html", true));
        Endpoint trial = Endpoint.parse("http://192.168.1.2:3101", true);
        check(trial != null && trial.allows(trial.origin + "/idle.html", true));
        check(!trial.allows("http://192.168.1.2:3001/api/idle", false));
        for (String path : new String[]{"/assets/idle-a.js", "/idle/knight.webp", "/assets/gear/set-15.svg",
                "/idle/lord15.webp", "/idle/slash.wav", "/api/idle", "/api/auth/guest"}) {
            check(app.allows(host + path, false));
            check(trial.allows(trial.origin + path, false));
            check(!app.allows(host + path, true));
        }
        check(!app.allows(host + ".example.org/idle.html", true));
        check(!app.allows(host + ":123/idle.html", true));
        check(!app.allows("http://play.example.org/idle.html", true));
        check(!app.allows(host + "/assets/../other", false));
        check(!app.allows("content://play.example.org/api/idle", false));
        if (args.length > 0) check(Endpoint.parse(args[0], false) != null);
        System.out.println("Endpoint checks passed");
    }
}
