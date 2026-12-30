package cn.qiji.idle;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/** 仅接受根地址或游戏入口。网络请求按协议、主机和实际端口匹配。 */
final class Endpoint {
    final String origin;
    static final String PAGE = "/idle.html";

    private Endpoint(String origin) {
        this.origin = origin;
    }

    static Endpoint parse(String text, boolean debug) {
        try {
            URI uri = new URI(text.trim());
            String site = originOf(uri);
            String path = uri.getRawPath();
            if (site == null || uri.getRawQuery() != null || uri.getRawFragment() != null) return null;
            if (!path.isEmpty() && !path.equals("/") && !path.equals(PAGE)) return null;
            if (site.startsWith("http:") && (!debug || !local(uri.getHost()))) return null;
            return new Endpoint(site);
        } catch (URISyntaxException invalid) {
            return null;
        }
    }

    private static String originOf(URI uri) {
        if (uri.getHost() == null || uri.getRawUserInfo() != null) return null;
        String scheme = uri.getScheme();
        boolean secure = "https".equalsIgnoreCase(scheme);
        if (!secure && !"http".equalsIgnoreCase(scheme)) return null;
        int port = uri.getPort();
        if (port == 0 || port > 65535 || uri.getRawAuthority().endsWith(":")) return null;
        String suffix = port == -1 || port == (secure ? 443 : 80) ? "" : ":" + port;
        return (secure ? "https://" : "http://") + uri.getHost().toLowerCase(Locale.ROOT) + suffix;
    }

    private static boolean local(String host) {
        if ("localhost".equalsIgnoreCase(host)) return true;
        String[] octets = host.split("\\.", -1);
        if (octets.length != 4) return false;
        for (String octet : octets) {
            if (!octet.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(octet) > 255) return false;
        }
        int first = Integer.parseInt(octets[0]), second = Integer.parseInt(octets[1]);
        return first == 127 || first == 10 || (first == 192 && second == 168)
            || (first == 172 && second >= 16 && second <= 31);
    }

    boolean allows(String url, boolean mainFrame) {
        try {
            URI uri = new URI(url);
            if (!origin.equals(originOf(uri))) return false;
            String path = uri.getRawPath();
            if (mainFrame) return PAGE.equals(path);
            return !path.contains("..") && !path.contains("%")
                && (path.startsWith("/assets/") || path.startsWith("/idle/") || path.startsWith("/api/"));
        } catch (URISyntaxException invalid) {
            return false;
        }
    }
}
