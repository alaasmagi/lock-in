using Web.Configuration;

namespace Tests;

public class RequiredConfigurationTests
{
    private string? _originalAppPort;
    private string? _originalCorsAllowedOrigins;

    [SetUp]
    public void SetUp()
    {
        _originalAppPort = Environment.GetEnvironmentVariable("APP_PORT");
        _originalCorsAllowedOrigins = Environment.GetEnvironmentVariable("CORS_ALLOWED_ORIGINS");
    }

    [TearDown]
    public void TearDown()
    {
        Environment.SetEnvironmentVariable("APP_PORT", _originalAppPort);
        Environment.SetEnvironmentVariable("CORS_ALLOWED_ORIGINS", _originalCorsAllowedOrigins);
    }

    [Test]
    public void AppPort_Set_ReturnsPort()
    {
        Environment.SetEnvironmentVariable("APP_PORT", "8080");

        Assert.That(RequiredConfiguration.AppPort(), Is.EqualTo(8080));
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("abc")]
    [TestCase("0")]
    public void AppPort_MissingOrInvalid_Throws(string? value)
    {
        Environment.SetEnvironmentVariable("APP_PORT", value);

        Assert.That(() => RequiredConfiguration.AppPort(), Throws.InvalidOperationException);
    }

    [Test]
    public void CorsAllowedOrigins_CommaSeparated_ReturnsTrimmedOrigins()
    {
        Environment.SetEnvironmentVariable("CORS_ALLOWED_ORIGINS", "https://lockin.example.com, http://localhost:5173");

        Assert.That(
            RequiredConfiguration.CorsAllowedOrigins(),
            Is.EqualTo(new[] { "https://lockin.example.com", "http://localhost:5173" }));
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("lockin.example.com")]
    [TestCase("https://lockin.example.com/")]
    [TestCase("https://lockin.example.com/app")]
    [TestCase("ftp://lockin.example.com")]
    [TestCase("*")]
    public void CorsAllowedOrigins_MissingOrInvalid_Throws(string? value)
    {
        Environment.SetEnvironmentVariable("CORS_ALLOWED_ORIGINS", value);

        Assert.That(() => RequiredConfiguration.CorsAllowedOrigins(), Throws.InvalidOperationException);
    }
}
