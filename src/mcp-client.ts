import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type Anthropic from "@anthropic-ai/sdk";

export interface MCPTool {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
}

type ToolResultContent = Anthropic.ToolResultBlockParam["content"];

export class PlaywrightMCPClient {
  private client: Client;

  constructor() {
    this.client = new Client(
      { name: "agentic-test-pipeline", version: "0.1.0" },
      { capabilities: {} }
    );
  }

  async connect() {
    const transport = new StdioClientTransport({
      command: "npx",
      args: ["@playwright/mcp@latest", "--headless"],
    });
    await this.client.connect(transport);
  }

  async listTools(): Promise<MCPTool[]> {
    const result = await this.client.listTools();
    return result.tools as MCPTool[];
  }

  async callTool(
    name: string,
    args: Record<string, unknown>
  ): Promise<ToolResultContent> {
    const result = await this.client.callTool({ name, arguments: args });
    const rawContent = result.content as Array<{
      type: string;
      text?: string;
      data?: string;
      mimeType?: string;
    }>;

    const content: ToolResultContent = rawContent.map((c) => {
      if (c.type === "image" && c.data) {
        return {
          type: "image" as const,
          source: {
            type: "base64" as const,
            media_type: (c.mimeType ?? "image/png") as "image/png",
            data: c.data,
          },
        };
      }
      return { type: "text" as const, text: c.text ?? "" };
    });

    return content;
  }

  async disconnect() {
    await this.client.close();
  }
}
