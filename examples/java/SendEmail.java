// examples/java/SendEmail.java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class SendEmail {
    public static void main(String[] args) throws Exception {
        String json = "{\"template\":\"welcome\",\"to\":\"customer@example.com\",\"variables\":{\"name\":\"John\",\"company_name\":\"Acme Inc\"}}";

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create("https://your-mail-engine.com/api/v1/emails/send"))
            .header("Authorization", "Bearer sk_live_your_key")
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json))
            .build();

        HttpResponse<String> response = HttpClient.newHttpClient()
            .send(request, HttpResponse.BodyHandlers.ofString());

        System.out.println(response.body());
    }
}