namespace SkinArt_Manager
{
    public class Configuration
    {
        public static string PrivateKey =>
            Environment.GetEnvironmentVariable("JWT_PRIVATE_KEY")
            ?? throw new InvalidOperationException("A variável de ambiente JWT_PRIVATE_KEY não está configurada.");
    }
}
