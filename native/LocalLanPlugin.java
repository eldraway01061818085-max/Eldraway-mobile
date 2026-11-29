package com.eldraway.mobilewarfare;

import android.content.Context;
import android.net.wifi.WifiManager;
import android.util.Log;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "LocalLan")
public class LocalLanPlugin extends Plugin {
    private static final String TAG = "EldrawayLAN";
    private static final int TCP_PORT = 47831;
    private static final int DISCOVERY_PORT = 47832;
    private static final int DEFAULT_MAX_PLAYERS = 10;
    private volatile int roomMaxPlayers = DEFAULT_MAX_PLAYERS;

    private final ExecutorService workers = Executors.newCachedThreadPool();
    private final Map<String, ClientConnection> clients = new ConcurrentHashMap<>();
    private volatile ServerSocket server;
    private volatile DatagramSocket discoverySocket;
    private volatile boolean hosting = false;
    private volatile String roomName = "غرفة الدراوي";
    private volatile String hostPlayerName = "المضيف";
    private volatile String roomMap = "desert";
    private volatile String roomMode = "Death Match";
    private volatile String roomDifficulty = "NORMAL";
    private volatile int roomMinutes = 5;
    private volatile int roomBots = 0;
    private volatile String roomCode = "";
    private volatile String hostIp = "";
    private volatile Socket joinedSocket;
    private volatile BufferedWriter joinedWriter;
    private volatile boolean joined = false;
    private WifiManager.MulticastLock multicastLock;

    private static class ClientConnection {
        final String id;
        final Socket socket;
        final BufferedWriter writer;
        ClientConnection(String id, Socket socket, BufferedWriter writer) {
            this.id = id; this.socket = socket; this.writer = writer;
        }
    }

    @PluginMethod
    public void startHost(PluginCall call) {
        if (hosting) { call.resolve(hostInfo()); return; }
        roomName = call.getString("roomName", "غرفة الدراوي");
        hostPlayerName = call.getString("playerName", "المضيف");
        roomMap = call.getString("map", "desert");
        roomMode = call.getString("mode", "Death Match");
        roomDifficulty = call.getString("difficulty", "NORMAL");
        roomMinutes = Math.max(1, Math.min(20, call.getInt("minutes", 5)));
        roomBots = Math.max(0, Math.min(12, call.getInt("bots", 0)));
        roomMaxPlayers = Math.max(2, Math.min(12, call.getInt("maxPlayers", DEFAULT_MAX_PLAYERS)));
        roomCode = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        try {
            server = new ServerSocket(TCP_PORT, 20, InetAddress.getByName("0.0.0.0"));
            hostIp = findLocalIp();
            hosting = true;
            acquireMulticastLock();
            workers.execute(this::acceptClients);
            workers.execute(this::answerDiscovery);
            call.resolve(hostInfo());
        } catch (Exception e) {
            hosting = false;
            call.reject("تعذر إنشاء الغرفة على الشبكة المحلية: " + e.getMessage());
        }
    }

    @PluginMethod
    public void discover(PluginCall call) {
        final int durationMs = Math.max(1000, Math.min(6000, call.getInt("durationMs", 2500)));
        workers.execute(() -> {
            JSArray found = new JSArray();
            Map<String, Boolean> seen = new ConcurrentHashMap<>();
            try (DatagramSocket socket = new DatagramSocket()) {
                socket.setBroadcast(true);
                socket.setSoTimeout(350);
                byte[] request = "ELDRAWAY_DISCOVER_V1".getBytes("UTF-8");
                InetAddress broadcast = InetAddress.getByName("255.255.255.255");
                long until = System.currentTimeMillis() + durationMs;
                while (System.currentTimeMillis() < until) {
                    try {
                        socket.send(new DatagramPacket(request, request.length, broadcast, DISCOVERY_PORT));
                        byte[] buffer = new byte[2048];
                        DatagramPacket packet = new DatagramPacket(buffer, buffer.length);
                        socket.receive(packet);
                        JSONObject data = new JSONObject(new String(packet.getData(), packet.getOffset(), packet.getLength(), "UTF-8"));
                        String id = data.optString("code", packet.getAddress().getHostAddress());
                        if (!seen.containsKey(id)) {
                            seen.put(id, true);
                            JSObject item = new JSObject();
                            item.put("name", data.optString("name", "غرفة الدراوي"));
                            item.put("hostName", data.optString("hostName", "المستضيف"));
                            item.put("code", id);
                            item.put("map", data.optString("map", "desert"));
                            item.put("mode", data.optString("mode", "Death Match"));
                            item.put("difficulty", data.optString("difficulty", "NORMAL"));
                            item.put("minutes", data.optInt("minutes", 5));
                            item.put("bots", data.optInt("bots", 0));
                            item.put("players", data.optInt("players", 1));
                            item.put("maxPlayers", data.optInt("maxPlayers", DEFAULT_MAX_PLAYERS));
                            item.put("ip", packet.getAddress().getHostAddress());
                            item.put("port", TCP_PORT);
                            found.put(item);
                        }
                    } catch (java.net.SocketTimeoutException ignored) {
                    } catch (Exception e) {
                        Log.w(TAG, "Discovery packet ignored", e);
                    }
                }
                JSObject result = new JSObject();
                result.put("rooms", found);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("تعذر البحث عن الغرف: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void joinRoom(PluginCall call) {
        String ip = call.getString("ip", "");
        String name = call.getString("playerName", "لاعب");
        if (ip.isEmpty()) { call.reject("عنوان الغرفة غير موجود."); return; }
        workers.execute(() -> {
            try {
                Socket socket = new Socket(InetAddress.getByName(ip), TCP_PORT);
                socket.setKeepAlive(true);
                BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(), "UTF-8"));
                BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), "UTF-8"));
                JSONObject hello = new JSONObject();
                hello.put("type", "hello");
                hello.put("name", name);
                writer.write(hello.toString()); writer.newLine(); writer.flush();
                String response = reader.readLine();
                if (response == null) throw new Exception("لم يستجب صاحب الغرفة.");
                JSONObject accepted = new JSONObject(response);
                if (!accepted.optBoolean("accepted", false)) {
                    socket.close();
                    throw new Exception(accepted.optString("reason", "الغرفة ممتلئة أو مغلقة."));
                }
                JSObject result = new JSObject();
                result.put("connected", true);
                result.put("playerId", accepted.optString("playerId"));
                result.put("roomName", accepted.optString("roomName"));
                result.put("hostName", accepted.optString("hostName", "المستضيف"));
                result.put("code", accepted.optString("code", ""));
                result.put("maxPlayers", accepted.optInt("maxPlayers", DEFAULT_MAX_PLAYERS));
                result.put("map", accepted.optString("map"));
                result.put("mode", accepted.optString("mode", "Death Match"));
                result.put("difficulty", accepted.optString("difficulty", "NORMAL"));
                result.put("minutes", accepted.optInt("minutes", 5));
                result.put("bots", accepted.optInt("bots", 0));
                result.put("players", accepted.optInt("players"));
                joinedSocket = socket;
                joinedWriter = writer;
                joined = true;
                call.resolve(result);
                readClientMessages(socket, reader);
            } catch (Exception e) {
                call.reject("تعذر الانضمام للغرفة: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void sendToRoom(PluginCall call) {
        String message = call.getString("message", "");
        if (!hosting || message.isEmpty()) { call.reject("لا توجد غرفة مستضافة أو رسالة."); return; }
        for (ClientConnection client : clients.values()) {
            try {
                synchronized (client.writer) {
                    client.writer.write(message); client.writer.newLine(); client.writer.flush();
                }
            } catch (Exception e) { removeClient(client.id); }
        }
        call.resolve();
    }

    @PluginMethod
    public void sendMessage(PluginCall call) {
        String message = call.getString("message", "");
        if (message.isEmpty()) { call.reject("الرسالة فارغة."); return; }
        try {
            if (hosting) {
                for (ClientConnection client : clients.values()) {
                    synchronized (client.writer) {
                        client.writer.write(message);
                        client.writer.newLine();
                        client.writer.flush();
                    }
                }
                call.resolve();
                return;
            }
            Socket socket = joinedSocket;
            BufferedWriter writer = joinedWriter;
            if (!joined || socket == null || socket.isClosed() || writer == null) {
                call.reject("لا يوجد اتصال نشط بالغرفة.");
                return;
            }
            synchronized (writer) {
                writer.write(message);
                writer.newLine();
                writer.flush();
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("تعذر إرسال بيانات الغرفة: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopAll();
        call.resolve();
    }

    private JSObject hostInfo() {
        JSObject result = new JSObject();
        result.put("hosting", hosting);
        result.put("ip", hostIp);
        result.put("port", TCP_PORT);
        result.put("code", roomCode);
        result.put("name", roomName);
        result.put("hostName", hostPlayerName);
        result.put("map", roomMap);
        result.put("mode", roomMode);
        result.put("difficulty", roomDifficulty);
        result.put("minutes", roomMinutes);
        result.put("bots", roomBots);
        result.put("players", 1 + clients.size());
        result.put("maxPlayers", roomMaxPlayers);
        return result;
    }

    private void acceptClients() {
        while (hosting && server != null) {
            try {
                Socket socket = server.accept();
                socket.setKeepAlive(true);
                workers.execute(() -> handleNewClient(socket));
            } catch (Exception e) {
                if (hosting) Log.w(TAG, "Accept failed", e);
            }
        }
    }

    private void handleNewClient(Socket socket) {
        try {
            BufferedReader reader = new BufferedReader(new InputStreamReader(socket.getInputStream(), "UTF-8"));
            BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(), "UTF-8"));
            String first = reader.readLine();
            JSONObject hello = new JSONObject(first == null ? "{}" : first);
            if (!"hello".equals(hello.optString("type")) || 1 + clients.size() >= roomMaxPlayers) {
                JSONObject denied = new JSONObject(); denied.put("accepted", false);
                denied.put("reason", "الغرفة وصلت للحد الأقصى (" + roomMaxPlayers + " لاعبين).");
                writer.write(denied.toString()); writer.newLine(); writer.flush(); socket.close(); return;
            }
            String id = UUID.randomUUID().toString().substring(0, 8);
            ClientConnection client = new ClientConnection(id, socket, writer);
            clients.put(id, client);
            JSONObject accepted = new JSONObject();
            accepted.put("accepted", true); accepted.put("playerId", id);
            accepted.put("roomName", roomName); accepted.put("hostName", hostPlayerName); accepted.put("code", roomCode); accepted.put("maxPlayers", roomMaxPlayers); accepted.put("map", roomMap); accepted.put("mode", roomMode); accepted.put("difficulty", roomDifficulty); accepted.put("minutes", roomMinutes); accepted.put("bots", roomBots);
            accepted.put("players", 1 + clients.size());
            writer.write(accepted.toString()); writer.newLine(); writer.flush();
            JSObject joined = new JSObject();
            joined.put("playerId", id); joined.put("name", hello.optString("name", "لاعب"));
            joined.put("players", 1 + clients.size());
            notifyListeners("playerJoined", joined);
            readHostMessages(client, reader);
        } catch (Exception e) {
            try { socket.close(); } catch (Exception ignored) {}
        }
    }

    private void readHostMessages(ClientConnection client, BufferedReader reader) {
        try {
            String line;
            while (hosting && (line = reader.readLine()) != null) {
                // Attach the network connection id, then relay the packet to every
                // other peer. This lets the host and joined devices share room state.
                String relayLine = line;
                try {
                    JSONObject packet = new JSONObject(line);
                    packet.put("_senderId", client.id);
                    relayLine = packet.toString();
                } catch (Exception ignored) {
                    // Preserve non-JSON room messages for backward compatibility.
                }

                for (ClientConnection peer : clients.values()) {
                    if (peer.id.equals(client.id)) continue;
                    try {
                        synchronized (peer.writer) {
                            peer.writer.write(relayLine);
                            peer.writer.newLine();
                            peer.writer.flush();
                        }
                    } catch (Exception sendError) {
                        removeClient(peer.id);
                    }
                }

                JSObject event = new JSObject();
                event.put("playerId", client.id);
                event.put("message", relayLine);
                notifyListeners("message", event);
            }
        } catch (Exception ignored) {
        } finally { removeClient(client.id); }
    }

    private void readClientMessages(Socket socket, BufferedReader reader) {
        try {
            String line;
            while (!socket.isClosed() && (line = reader.readLine()) != null) {
                JSObject event = new JSObject(); event.put("message", line);
                notifyListeners("message", event);
            }
        } catch (Exception e) {
            Log.i(TAG, "Room connection ended", e);
        } finally {
            joined = false;
            joinedSocket = null;
            joinedWriter = null;
            try { socket.close(); } catch (Exception ignored) {}
            JSObject event = new JSObject(); event.put("disconnected", true);
            notifyListeners("roomDisconnected", event);
        }
    }

    private void answerDiscovery() {
        try {
            discoverySocket = new DatagramSocket(DISCOVERY_PORT, InetAddress.getByName("0.0.0.0"));
            discoverySocket.setBroadcast(true);
            byte[] buffer = new byte[256];
            while (hosting) {
                DatagramPacket request = new DatagramPacket(buffer, buffer.length);
                discoverySocket.receive(request);
                String text = new String(request.getData(), request.getOffset(), request.getLength(), "UTF-8");
                if (!"ELDRAWAY_DISCOVER_V1".equals(text)) continue;
                JSONObject response = new JSONObject();
                response.put("name", roomName); response.put("hostName", hostPlayerName); response.put("code", roomCode);
                response.put("map", roomMap); response.put("mode", roomMode); response.put("difficulty", roomDifficulty); response.put("minutes", roomMinutes); response.put("bots", roomBots); response.put("players", 1 + clients.size()); response.put("maxPlayers", roomMaxPlayers);
                byte[] bytes = response.toString().getBytes("UTF-8");
                discoverySocket.send(new DatagramPacket(bytes, bytes.length, request.getAddress(), request.getPort()));
            }
        } catch (SocketException e) {
            if (hosting) Log.w(TAG, "Discovery socket stopped", e);
        } catch (Exception e) {
            if (hosting) Log.w(TAG, "Discovery service error", e);
        }
    }

    private String findLocalIp() {
        try {
            WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            int ip = wifi.getConnectionInfo().getIpAddress();
            if (ip != 0) return (ip & 0xff) + "." + ((ip >> 8) & 0xff) + "." + ((ip >> 16) & 0xff) + "." + ((ip >> 24) & 0xff);
        } catch (Exception ignored) {}
        return "0.0.0.0";
    }

    private void acquireMulticastLock() {
        try {
            WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            multicastLock = wifi.createMulticastLock("eldraway-lan");
            multicastLock.setReferenceCounted(false);
            multicastLock.acquire();
        } catch (Exception e) { Log.w(TAG, "Multicast lock unavailable", e); }
    }

    private void removeClient(String id) {
        ClientConnection client = clients.remove(id);
        if (client != null) {
            try { client.socket.close(); } catch (Exception ignored) {}
            JSObject event = new JSObject(); event.put("playerId", id); event.put("players", 1 + clients.size());
            notifyListeners("playerLeft", event);
        }
    }

    private void stopAll() {
        hosting = false;
        try { if (server != null) server.close(); } catch (Exception ignored) {}
        try { if (discoverySocket != null) discoverySocket.close(); } catch (Exception ignored) {}
        for (String id : clients.keySet()) removeClient(id);
        joined = false;
        try { if (joinedSocket != null) joinedSocket.close(); } catch (Exception ignored) {}
        joinedSocket = null;
        joinedWriter = null;
        if (multicastLock != null && multicastLock.isHeld()) multicastLock.release();
        multicastLock = null;
        hostIp = ""; roomCode = "";
    }

    @Override
    protected void handleOnDestroy() {
        stopAll();
        workers.shutdownNow();
        super.handleOnDestroy();
    }
}
