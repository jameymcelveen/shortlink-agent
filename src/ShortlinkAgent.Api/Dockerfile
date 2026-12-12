# Build from the repo root: docker build -f src/ShortlinkAgent.Api/Dockerfile .
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /repo
COPY .editorconfig Directory.Build.props global.json ./
COPY src/ShortlinkAgent.Api/ShortlinkAgent.Api.csproj src/ShortlinkAgent.Api/
RUN dotnet restore src/ShortlinkAgent.Api
COPY src/ src/
RUN dotnet publish src/ShortlinkAgent.Api -c Release --no-restore -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENTRYPOINT ["dotnet", "ShortlinkAgent.Api.dll"]
